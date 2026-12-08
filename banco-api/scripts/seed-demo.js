// Recria o banco com dados de DEMONSTRACAO (pessoas ficticias) usando a propria API,
// para o painel do gerente e o app terem o que mostrar.
// ATENCAO: apaga clientes, contas, chaves e transacoes (o admin e mantido).
// Uso: npm run db:demo -- --confirmar      (a API precisa estar rodando)
import { conectar } from './_conexao.js';

if (!process.argv.includes('--confirmar')) {
  console.log('Isto APAGA todos os clientes, contas e transacoes. Rode com --confirmar para continuar:');
  console.log('  npm run db:demo -- --confirmar');
  process.exit(1);
}

const API = process.env.API_URL || 'http://localhost:3000';

function gerarCpf() {
  const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const dv = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * (a.length + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  n.push(dv(n)); n.push(dv(n));
  return n.join('');
}

async function chamar(metodo, rota, corpo, token) {
  const r = await fetch(API + rota, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dados = await r.json();
  if (!r.ok) throw new Error(`${metodo} ${rota}: ${dados.erro}`);
  return dados;
}

// 1) limpa (mantem a tabela admins)
const conn = await conectar();
await conn.query('SET FOREIGN_KEY_CHECKS = 0');
for (const t of ['transacoes', 'chaves_pix', 'contas', 'clientes']) await conn.query(`TRUNCATE TABLE ${t}`);
await conn.query('SET FOREIGN_KEY_CHECKS = 1');
await conn.query('ALTER TABLE contas AUTO_INCREMENT = 100001');

// 2) cadastra as pessoas
const pessoas = [
  ['Ana Beatriz Lima', 'ana.lima'], ['Carlos Eduardo Souza', 'carlos.souza'], ['Mariana Costa', 'mariana.costa'],
  ['Joao Pedro Alves', 'joao.alves'], ['Fernanda Rocha', 'fernanda.rocha'], ['Rafael Mendes', 'rafael.mendes'],
  ['Luiza Ferreira', 'luiza.ferreira'], ['Bruno Carvalho', 'bruno.carvalho'],
].map(([nome, usuario]) => ({ nome, email: `${usuario}@exemplo.com`, cpf: gerarCpf(), senha: '1234' }));

for (const p of pessoas) {
  const r = await chamar('POST', '/auth/cadastro', p);
  p.token = r.token;
  await chamar('POST', '/pix/chaves', { tipo: 'cpf', valor: p.cpf }, p.token);
  await chamar('POST', '/pix/chaves', { tipo: 'email', valor: p.email }, p.token);
  console.log(`conta ${r.conta.agencia}/${r.conta.numero}  ${p.nome}`);
}

// 3) movimenta: Pix entre elas (alguns valores altos para gerar contas no vermelho)
const motivos = ['Aluguel', 'Pizza de sexta', 'Divisao do uber', 'Presente', 'Mensalidade', 'Mercado', 'Emprestimo', 'Conserto do carro', 'Show'];
const valores = [35, 48.9, 120, 250, 80, 600, 1500, 90, 310, 15.5, 700, 1200, 55, 420, 180, 950, 25, 2100, 64, 330];
let ok = 0;
for (let i = 0; i < valores.length; i++) {
  const de = pessoas[i % pessoas.length];
  const para = pessoas[(i * 3 + 1) % pessoas.length];
  if (de === para) continue;
  try {
    await chamar('POST', '/pix/transferir', { chave: i % 2 ? para.cpf : para.email, valor: valores[i], descricao: motivos[i % motivos.length] }, de.token);
    ok++;
  } catch (e) {
    console.log('  (ignorado)', e.message);
  }
}
console.log(`${ok} Pix realizados`);

// 4) espalha as datas pelos ultimos 6 dias (em ordem), para o grafico do painel ficar realista
const [ids] = await conn.query('SELECT id FROM transacoes ORDER BY id');
const passo = (6 * 24 * 60) / ids.length;
for (let i = 0; i < ids.length; i++) {
  await conn.execute('UPDATE transacoes SET criado_em = NOW() - INTERVAL ? MINUTE WHERE id = ?', [Math.round((ids.length - i) * passo), ids[i].id]);
}
await conn.end();
console.log('Pronto. Senha de todas as contas de demonstracao: 1234');
