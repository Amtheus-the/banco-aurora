import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { pool } from './db.js';
import { rotasAuth } from './routes/auth.js';
import { rotasContas } from './routes/contas.js';
import { rotasPix } from './routes/pix.js';
import { rotasAdmin } from './routes/admin.js';

const app = express();
app.use(helmet());
app.use(cors()); // desenvolvimento: libera app e painel. Em producao, restrinja as origens.
app.use(express.json({ limit: '100kb' }));

// verifica se a API e o banco estao de pe
app.get('/saude', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ api: 'ok', banco: 'ok' });
  } catch (e) {
    res.status(503).json({ api: 'ok', banco: 'indisponivel' });
  }
});

app.use('/auth', rotasAuth);
app.use('/contas', rotasContas);
app.use('/pix', rotasPix);
app.use('/admin', rotasAdmin);

app.use((_req, res) => res.status(404).json({ erro: 'Rota nao encontrada.' }));

// tratador de erros: registra no terminal e responde sem vazar detalhes internos
app.use((erro, _req, res, _next) => {
  console.error('[ERRO]', erro);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

app.listen(config.porta, '0.0.0.0', () => {
  console.log(`API do banco rodando em http://localhost:${config.porta}`);
});
