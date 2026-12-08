import { Router } from 'express';
import { pool } from '../db.js';
import { autenticar } from '../middleware/auth.js';
import { reais, contaParaJson } from '../utils/validacao.js';

export const rotasAdmin = Router();
rotasAdmin.use(autenticar('admin'));

// CPF mascarado: o gerente ve ***.123.456-** (nao precisa do CPF inteiro)
const mascaraCpf = (cpf) => `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`;

// GET /admin/resumo -> numeros gerais do banco + Pix por dia (ultimos 7 dias)
rotasAdmin.get('/resumo', async (_req, res, next) => {
  try {
    const [[g]] = await pool.query(`
      SELECT (SELECT COUNT(*) FROM clientes) AS clientes,
             COUNT(*) AS contas,
             COALESCE(SUM(saldo_centavos), 0) AS saldo_total,
             COALESCE(SUM(saldo_centavos < 0), 0) AS contas_negativas
        FROM contas`);
    const [[t]] = await pool.query(`
      SELECT COUNT(*) AS total,
             COALESCE(SUM(tipo = 'pix'), 0) AS qtd_pix,
             COALESCE(SUM(CASE WHEN tipo = 'pix' THEN valor_centavos END), 0) AS volume_pix
        FROM transacoes`);
    const [dias] = await pool.query(`
      SELECT DATE(criado_em) AS dia, COUNT(*) AS qtd, SUM(valor_centavos) AS volume
        FROM transacoes
       WHERE tipo = 'pix' AND criado_em >= CURDATE() - INTERVAL 6 DAY
       GROUP BY DATE(criado_em) ORDER BY dia`);
    res.json({
      clientes: Number(g.clientes),
      contas: Number(g.contas),
      saldoTotal: reais(g.saldo_total),
      contasNegativas: Number(g.contas_negativas),
      transacoes: Number(t.total),
      qtdPix: Number(t.qtd_pix),
      volumePix: reais(t.volume_pix),
      pixPorDia: dias.map((d) => ({
        dia: new Date(d.dia).toLocaleDateString('sv-SE'), // AAAA-MM-DD no fuso local
        qtd: Number(d.qtd),
        volume: reais(d.volume),
      })),
    });
  } catch (e) { next(e); }
});

// GET /admin/contas?busca=&ordem=saldo|recente&pagina=1
rotasAdmin.get('/contas', async (req, res, next) => {
  try {
    const busca = String(req.query.busca ?? '').trim();
    const porPagina = 20;
    const pagina = Math.max(parseInt(req.query.pagina, 10) || 1, 1);
    const ordem = req.query.ordem === 'saldo' ? 'c.saldo_centavos DESC' : 'c.id DESC';

    const filtro = busca ? 'WHERE cl.nome LIKE ? OR cl.cpf LIKE ? OR cl.email LIKE ? OR c.numero LIKE ?' : '';
    const params = busca ? Array(4).fill(`%${busca.replace(/[%_]/g, '')}%`) : [];

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM contas c JOIN clientes cl ON cl.id = c.cliente_id ${filtro}`, params);
    const [linhas] = await pool.query(
      `SELECT c.id, c.agencia, c.numero, c.tipo, c.saldo_centavos, c.limite_centavos, c.criado_em,
              cl.nome, cl.cpf, cl.email,
              (SELECT COUNT(*) FROM chaves_pix k WHERE k.conta_id = c.id) AS qtd_chaves
         FROM contas c JOIN clientes cl ON cl.id = c.cliente_id
         ${filtro} ORDER BY ${ordem} LIMIT ? OFFSET ?`,
      [...params, porPagina, (pagina - 1) * porPagina]);

    res.json({
      total: Number(total),
      pagina,
      paginas: Math.max(Math.ceil(total / porPagina), 1),
      contas: linhas.map((l) => ({
        id: l.id, nome: l.nome, cpf: mascaraCpf(l.cpf), email: l.email,
        ...contaParaJson(l), qtdChaves: Number(l.qtd_chaves), criadaEm: l.criado_em,
      })),
    });
  } catch (e) { next(e); }
});

// GET /admin/contas/:id -> detalhe: dados, chaves Pix e ultimas movimentacoes
rotasAdmin.get('/contas/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [[c]] = await pool.execute(
      'SELECT c.*, cl.nome, cl.cpf, cl.email FROM contas c JOIN clientes cl ON cl.id = c.cliente_id WHERE c.id = ?', [id]);
    if (!c) return res.status(404).json({ erro: 'Conta nao encontrada.' });
    const [chaves] = await pool.execute('SELECT id, tipo, valor FROM chaves_pix WHERE conta_id = ?', [id]);
    const [mov] = await pool.query(TRANSACOES_SQL + ' WHERE t.conta_origem_id = ? OR t.conta_destino_id = ? ORDER BY t.id DESC LIMIT 50', [id, id]);
    res.json({
      conta: { id: c.id, nome: c.nome, cpf: mascaraCpf(c.cpf), email: c.email, ...contaParaJson(c), criadaEm: c.criado_em },
      chaves,
      transacoes: mov.map(paraJson),
    });
  } catch (e) { next(e); }
});

const TRANSACOES_SQL = `
  SELECT t.id, t.tipo, t.valor_centavos, t.descricao, t.criado_em,
         co.numero AS numero_origem, clo.nome AS nome_origem,
         cd.numero AS numero_destino, cld.nome AS nome_destino
    FROM transacoes t
    LEFT JOIN contas co ON co.id = t.conta_origem_id
    LEFT JOIN clientes clo ON clo.id = co.cliente_id
    LEFT JOIN contas cd ON cd.id = t.conta_destino_id
    LEFT JOIN clientes cld ON cld.id = cd.cliente_id`;

const paraJson = (t) => ({
  id: t.id, tipo: t.tipo, valor: reais(t.valor_centavos), descricao: t.descricao, data: t.criado_em,
  origem: t.numero_origem ? { conta: t.numero_origem, nome: t.nome_origem } : null,
  destino: t.numero_destino ? { conta: t.numero_destino, nome: t.nome_destino } : null,
});

// GET /admin/transacoes?tipo=pix&limite=100 -> movimentacao geral do banco
rotasAdmin.get('/transacoes', async (req, res, next) => {
  try {
    const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 100, 1), 500);
    const tipo = ['deposito', 'pix', 'tarifa'].includes(req.query.tipo) ? req.query.tipo : null;
    const [linhas] = await pool.query(
      `${TRANSACOES_SQL} ${tipo ? 'WHERE t.tipo = ?' : ''} ORDER BY t.id DESC LIMIT ?`,
      tipo ? [tipo, limite] : [limite]);
    res.json({ transacoes: linhas.map(paraJson) });
  } catch (e) { next(e); }
});
