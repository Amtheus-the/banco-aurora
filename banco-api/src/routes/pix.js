import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { pool, comTransacao } from '../db.js';
import { autenticar } from '../middleware/auth.js';
import { cpfValido, emailValido, soDigitos, reais } from '../utils/validacao.js';

export const rotasPix = Router();
rotasPix.use(autenticar('cliente'));

const MAX_CHAVES = 5;

// Normaliza e valida a chave conforme o tipo. Retorna { valor } ou { erro }.
function normalizarChave(tipo, valor) {
  switch (tipo) {
    case 'cpf': {
      const v = soDigitos(valor);
      return cpfValido(v) ? { valor: v } : { erro: 'CPF invalido.' };
    }
    case 'email': {
      const v = String(valor ?? '').trim().toLowerCase();
      return emailValido(v) ? { valor: v } : { erro: 'E-mail invalido.' };
    }
    case 'telefone': {
      const v = soDigitos(valor);
      return v.length === 10 || v.length === 11 ? { valor: v } : { erro: 'Telefone invalido (use DDD + numero).' };
    }
    case 'aleatoria':
      return { valor: randomUUID() };
    default:
      return { erro: 'Tipo de chave invalido.' };
  }
}

// Acha a chave de qualquer formato digitado (CPF/telefone so digitos, email minusculo)
async function buscarChave(conn, texto) {
  const t = String(texto ?? '').trim();
  const candidatos = [...new Set([t, t.toLowerCase(), soDigitos(t)].filter(Boolean))];
  const marcas = candidatos.map(() => '?').join(',');
  const [linhas] = await conn.execute(
    `SELECT k.id, k.tipo, k.valor, c.id AS conta_id, c.agencia, c.numero, cl.nome
       FROM chaves_pix k JOIN contas c ON c.id = k.conta_id JOIN clientes cl ON cl.id = c.cliente_id
      WHERE k.valor IN (${marcas}) LIMIT 1`,
    candidatos
  );
  return linhas[0];
}

// GET /pix/chaves
rotasPix.get('/chaves', async (req, res, next) => {
  try {
    const [chaves] = await pool.execute('SELECT id, tipo, valor FROM chaves_pix WHERE conta_id = ?', [req.usuario.contaId]);
    res.json({ chaves });
  } catch (e) { next(e); }
});

// POST /pix/chaves  { tipo, valor? }   (aleatoria nao precisa de valor)
rotasPix.post('/chaves', async (req, res, next) => {
  try {
    let { tipo, valor } = req.body ?? {};
    // chave CPF so pode ser o CPF do proprio titular (ignora o valor enviado)
    if (tipo === 'cpf') {
      const [[dono]] = await pool.execute(
        'SELECT cl.cpf FROM clientes cl JOIN contas c ON c.cliente_id = cl.id WHERE c.id = ?', [req.usuario.contaId]);
      valor = dono.cpf;
    }
    const n = normalizarChave(tipo, valor);
    if (n.erro) return res.status(400).json({ erro: n.erro });

    const [[{ total }]] = await pool.execute('SELECT COUNT(*) AS total FROM chaves_pix WHERE conta_id = ?', [req.usuario.contaId]);
    if (total >= MAX_CHAVES) return res.status(400).json({ erro: `Limite de ${MAX_CHAVES} chaves por conta.` });

    const [r] = await pool.execute('INSERT INTO chaves_pix (conta_id, tipo, valor) VALUES (?, ?, ?)', [req.usuario.contaId, tipo, n.valor]);
    res.status(201).json({ chave: { id: r.insertId, tipo, valor: n.valor } });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'Essa chave ja esta cadastrada.' });
    next(e);
  }
});

// DELETE /pix/chaves/:id
rotasPix.delete('/chaves/:id', async (req, res, next) => {
  try {
    const [r] = await pool.execute('DELETE FROM chaves_pix WHERE id = ? AND conta_id = ?', [Number(req.params.id), req.usuario.contaId]);
    if (!r.affectedRows) return res.status(404).json({ erro: 'Chave nao encontrada.' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// GET /pix/consulta?chave=...  -> quem e o destinatario (tela de confirmacao)
rotasPix.get('/consulta', async (req, res, next) => {
  try {
    const k = await buscarChave(pool, req.query.chave);
    if (!k) return res.status(404).json({ erro: 'Chave nao encontrada.' });
    res.json({ nome: k.nome, tipo: k.tipo, chave: k.valor, agencia: k.agencia, conta: k.numero });
  } catch (e) { next(e); }
});

class ErroNegocio extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status; }
}

// POST /pix/transferir  { chave, valor (reais), descricao? }
rotasPix.post('/transferir', async (req, res, next) => {
  try {
    const { chave, descricao } = req.body ?? {};
    const centavos = Math.round(Number(req.body?.valor) * 100);
    if (!Number.isFinite(centavos) || centavos <= 0) return res.status(400).json({ erro: 'Valor invalido.' });

    const origemId = req.usuario.contaId;
    const desc = String(descricao ?? '').trim().slice(0, 140) || 'Pix';

    const resultado = await comTransacao(async (conn) => {
      const k = await buscarChave(conn, chave);
      if (!k) throw new ErroNegocio(404, 'Chave Pix nao encontrada.');
      if (k.conta_id === origemId) throw new ErroNegocio(400, 'Voce nao pode enviar Pix para si mesmo.');

      // Trava as duas contas sempre na mesma ordem (evita deadlock entre Pix cruzados)
      const ids = [origemId, k.conta_id].sort((a, b) => a - b);
      const [travadas] = await conn.execute('SELECT id, saldo_centavos, limite_centavos FROM contas WHERE id IN (?, ?) ORDER BY id FOR UPDATE', ids);
      const origem = travadas.find((c) => c.id === origemId);

      if (Number(origem.saldo_centavos) + Number(origem.limite_centavos) < centavos) {
        throw new ErroNegocio(422, 'Saldo insuficiente (considerando o limite do cheque especial).');
      }

      await conn.execute('UPDATE contas SET saldo_centavos = saldo_centavos - ? WHERE id = ?', [centavos, origemId]);
      await conn.execute('UPDATE contas SET saldo_centavos = saldo_centavos + ? WHERE id = ?', [centavos, k.conta_id]);
      const [t] = await conn.execute(
        "INSERT INTO transacoes (tipo, conta_origem_id, conta_destino_id, valor_centavos, descricao) VALUES ('pix', ?, ?, ?, ?)",
        [origemId, k.conta_id, centavos, desc]
      );
      const [[nova]] = await conn.execute('SELECT saldo_centavos FROM contas WHERE id = ?', [origemId]);
      return { id: t.insertId, destinatario: k.nome, chave: k.valor, saldoApos: reais(nova.saldo_centavos) };
    });

    res.status(201).json({ ok: true, comprovante: { ...resultado, valor: reais(centavos), descricao: desc, data: new Date().toISOString() } });
  } catch (e) {
    if (e instanceof ErroNegocio) return res.status(e.status).json({ erro: e.message });
    next(e);
  }
});
