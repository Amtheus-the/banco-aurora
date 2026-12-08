import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { pool, comTransacao } from '../db.js';
import { gerarToken } from '../middleware/auth.js';
import { cpfValido, emailValido, soDigitos, numeroConta, contaParaJson } from '../utils/validacao.js';

export const rotasAuth = Router();

const BONUS_BOAS_VINDAS_CENTAVOS = 100000; // R$ 1.000,00 ficticios para testar

// POST /auth/cadastro  { nome, cpf, email, senha }
rotasAuth.post('/cadastro', async (req, res, next) => {
  try {
    const { nome, cpf, email, senha, celular, nascimento, perfilUso } = req.body ?? {};
    const cpfLimpo = soDigitos(cpf);
    const celularLimpo = celular ? soDigitos(celular) : null;
    const perfil = ['pessoal', 'salario', 'inss'].includes(perfilUso) ? perfilUso : null;
    // nascimento opcional (AAAA-MM-DD), mas se vier precisa ser uma data real
    let nasc = null;
    if (nascimento) {
      const d = new Date(`${nascimento}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== nascimento || d > new Date()) {
        return res.status(400).json({ erro: 'Data de nascimento invalida.' });
      }
      nasc = nascimento;
    }
    if (celularLimpo && celularLimpo.length !== 10 && celularLimpo.length !== 11) {
      return res.status(400).json({ erro: 'Celular invalido (DDD + numero).' });
    }

    if (!nome || String(nome).trim().length < 3) return res.status(400).json({ erro: 'Informe o nome completo.' });
    if (!cpfValido(cpfLimpo)) return res.status(400).json({ erro: 'CPF invalido.' });
    if (!emailValido(email)) return res.status(400).json({ erro: 'E-mail invalido.' });
    if (!senha || String(senha).length < 4) return res.status(400).json({ erro: 'A senha precisa ter ao menos 4 caracteres.' });

    const senhaHash = await bcrypt.hash(String(senha), 10);

    // Cliente + conta + bonus: tudo na mesma transacao
    const { conta, clienteId } = await comTransacao(async (conn) => {
      const [r1] = await conn.execute(
        'INSERT INTO clientes (nome, cpf, email, senha_hash, celular, data_nascimento, perfil_uso) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [String(nome).trim(), cpfLimpo, String(email).trim().toLowerCase(), senhaHash, celularLimpo, nasc, perfil]
      );
      const clienteId = r1.insertId;

      // numero provisorio unico; depois vira "id-DV" (precisa do id gerado)
      const [r2] = await conn.execute(
        'INSERT INTO contas (cliente_id, numero, saldo_centavos) VALUES (?, ?, ?)',
        [clienteId, `tmp-${randomUUID()}`, BONUS_BOAS_VINDAS_CENTAVOS]
      );
      const contaId = r2.insertId;
      await conn.execute('UPDATE contas SET numero = ? WHERE id = ?', [numeroConta(contaId), contaId]);

      await conn.execute(
        "INSERT INTO transacoes (tipo, conta_destino_id, valor_centavos, descricao) VALUES ('deposito', ?, ?, 'Bonus de boas-vindas (ficticio)')",
        [contaId, BONUS_BOAS_VINDAS_CENTAVOS]
      );
      const [[conta]] = await conn.execute('SELECT * FROM contas WHERE id = ?', [contaId]);
      return { conta, clienteId };
    });

    const token = gerarToken({ papel: 'cliente', clienteId, contaId: conta.id });
    res.status(201).json({ token, cliente: { id: clienteId, nome: String(nome).trim() }, conta: contaParaJson(conta) });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'CPF ou e-mail ja cadastrado.' });
    next(erro);
  }
});

// POST /auth/login  { cpf, senha }  ou  { agencia, conta, senha }
rotasAuth.post('/login', async (req, res, next) => {
  try {
    const { cpf, agencia, conta, senha } = req.body ?? {};
    if (!senha) return res.status(400).json({ erro: 'Informe a senha.' });

    let linhas;
    if (cpf) {
      [linhas] = await pool.execute(
        `SELECT cl.id AS clienteId, cl.nome, cl.senha_hash, c.* FROM clientes cl
           JOIN contas c ON c.cliente_id = cl.id WHERE cl.cpf = ? LIMIT 1`,
        [soDigitos(cpf)]
      );
    } else if (agencia && conta) {
      [linhas] = await pool.execute(
        `SELECT cl.id AS clienteId, cl.nome, cl.senha_hash, c.* FROM clientes cl
           JOIN contas c ON c.cliente_id = cl.id WHERE c.agencia = ? AND REPLACE(c.numero, '-', '') = ? LIMIT 1`,
        // aceita "100001-2" ou "1000012" (so os digitos importam)
        [soDigitos(agencia).padStart(4, '0'), soDigitos(conta)]
      );
    } else {
      return res.status(400).json({ erro: 'Informe CPF, ou agencia e conta.' });
    }

    // mesma mensagem para "nao existe" e "senha errada": nao revela quais contas existem
    const invalido = () => res.status(401).json({ erro: 'Dados de acesso invalidos.' });
    const linha = linhas[0];
    // motivo so no terminal do servidor (a resposta ao cliente continua generica)
    const quem = cpf ? 'cpf' : `ag ${JSON.stringify(agencia)} conta ${JSON.stringify(conta)}`;
    if (!linha) { console.log(`[LOGIN] falhou: conta nao encontrada (${quem})`); return invalido(); }
    if (!(await bcrypt.compare(String(senha), linha.senha_hash))) { console.log(`[LOGIN] falhou: senha errada (${quem}, senha com ${String(senha).length} caracteres)`); return invalido(); }

    const token = gerarToken({ papel: 'cliente', clienteId: linha.clienteId, contaId: linha.id });
    res.json({ token, cliente: { id: linha.clienteId, nome: linha.nome }, conta: contaParaJson(linha) });
  } catch (erro) {
    next(erro);
  }
});

// POST /auth/admin/login  { email, senha }   (painel do gerente)
rotasAuth.post('/admin/login', async (req, res, next) => {
  try {
    const { email, senha } = req.body ?? {};
    if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    const [linhas] = await pool.execute('SELECT * FROM admins WHERE email = ? LIMIT 1', [String(email).trim().toLowerCase()]);
    const admin = linhas[0];
    if (!admin || !(await bcrypt.compare(String(senha), admin.senha_hash))) {
      return res.status(401).json({ erro: 'Dados de acesso invalidos.' });
    }
    res.json({ token: gerarToken({ papel: 'admin', adminId: admin.id }), admin: { id: admin.id, nome: admin.nome } });
  } catch (erro) {
    next(erro);
  }
});
