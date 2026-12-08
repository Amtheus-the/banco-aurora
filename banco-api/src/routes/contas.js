import { Router } from 'express';
import { pool } from '../db.js';
import { autenticar } from '../middleware/auth.js';
import { contaParaJson, reais } from '../utils/validacao.js';

export const rotasContas = Router();
rotasContas.use(autenticar('cliente'));

// GET /contas/me  -> dados da conta logada (saldo, limite, disponivel) e chaves Pix
rotasContas.get('/me', async (req, res, next) => {
  try {
    const [[conta]] = await pool.execute(
      `SELECT c.*, cl.nome FROM contas c JOIN clientes cl ON cl.id = c.cliente_id WHERE c.id = ?`,
      [req.usuario.contaId]
    );
    if (!conta) return res.status(404).json({ erro: 'Conta nao encontrada.' });
    const [chaves] = await pool.execute('SELECT id, tipo, valor FROM chaves_pix WHERE conta_id = ?', [conta.id]);
    res.json({ titular: conta.nome, conta: contaParaJson(conta), chavesPix: chaves });
  } catch (erro) {
    next(erro);
  }
});

// GET /contas/me/extrato?limite=50  -> movimentacoes em que a conta e origem ou destino
rotasContas.get('/me/extrato', async (req, res, next) => {
  try {
    const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 50, 1), 200);
    const contaId = req.usuario.contaId;
    const [linhas] = await pool.query(
      `SELECT t.id, t.tipo, t.valor_centavos, t.descricao, t.criado_em,
              t.conta_origem_id, t.conta_destino_id,
              co.numero AS numero_origem, cd.numero AS numero_destino,
              clo.nome AS nome_origem, cld.nome AS nome_destino
         FROM transacoes t
         LEFT JOIN contas co ON co.id = t.conta_origem_id
         LEFT JOIN contas cd ON cd.id = t.conta_destino_id
         LEFT JOIN clientes clo ON clo.id = co.cliente_id
         LEFT JOIN clientes cld ON cld.id = cd.cliente_id
        WHERE t.conta_origem_id = ? OR t.conta_destino_id = ?
        ORDER BY t.criado_em DESC, t.id DESC
        LIMIT ?`,
      [contaId, contaId, limite]
    );
    // Entrada = esta conta e o destino; saida = esta conta e a origem
    const extrato = linhas.map((t) => {
      const entrada = t.conta_destino_id === contaId && t.conta_origem_id !== contaId;
      return {
        id: t.id,
        tipo: t.tipo,
        descricao: t.descricao,
        valor: reais(entrada ? t.valor_centavos : -t.valor_centavos),
        contraparte: entrada ? t.numero_origem : t.numero_destino,
        contraparteNome: entrada ? t.nome_origem : t.nome_destino,
        data: t.criado_em,
      };
    });
    res.json({ extrato });
  } catch (erro) {
    next(erro);
  }
});
