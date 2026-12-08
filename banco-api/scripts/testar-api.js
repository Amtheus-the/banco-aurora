// Teste de ponta a ponta da API (a API precisa estar rodando). Uso: npm run test:api
const BASE = process.env.API_URL || 'http://localhost:3000';

function gerarCpf() {
  const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const dv = (arr) => {
    let s = 0;
    for (let i = 0; i < arr.length; i++) s += arr[i] * (arr.length + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  n.push(dv(n));
  n.push(dv(n));
  return n.join('');
}

async function chamar(metodo, rota, corpo, token) {
  const r = await fetch(BASE + rota, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  return { status: r.status, dados: await r.json() };
}

let falhas = 0;
const confere = (nome, cond, extra = '') => {
  console.log(`${cond ? 'OK   ' : 'FALHA'} ${nome} ${extra}`);
  if (!cond) falhas++;
};

const cpf = gerarCpf();
const email = `teste${Date.now()}@exemplo.com`;

let r = await chamar('GET', '/saude');
confere('saude', r.status === 200 && r.dados.banco === 'ok');

r = await chamar('POST', '/auth/cadastro', { nome: 'Fulano de Teste', cpf: '11111111111', email, senha: '1234' });
confere('cadastro com CPF invalido e rejeitado', r.status === 400);

r = await chamar('POST', '/auth/cadastro', { nome: 'Fulano de Teste', cpf, email, senha: '1234' });
confere('cadastro', r.status === 201, `conta ${r.dados.conta?.agencia}/${r.dados.conta?.numero}`);
confere('bonus de R$ 1000', r.dados.conta?.saldo === 1000);
const numero = r.dados.conta?.numero;

r = await chamar('POST', '/auth/cadastro', { nome: 'Outro', cpf, email: 'outro@exemplo.com', senha: '1234' });
confere('CPF duplicado -> 409', r.status === 409);

r = await chamar('POST', '/auth/login', { cpf, senha: 'errada' });
confere('login com senha errada -> 401', r.status === 401);

r = await chamar('POST', '/auth/login', { cpf, senha: '1234' });
confere('login por CPF', r.status === 200 && !!r.dados.token);
const token = r.dados.token;

r = await chamar('POST', '/auth/login', { agencia: '0001', conta: numero, senha: '1234' });
confere('login por agencia + conta', r.status === 200);

r = await chamar('GET', '/contas/me');
confere('rota protegida sem token -> 401', r.status === 401);

r = await chamar('GET', '/contas/me', null, token);
confere('GET /contas/me', r.status === 200 && r.dados.conta?.saldo === 1000);

r = await chamar('GET', '/contas/me/extrato', null, token);
confere('extrato', r.status === 200 && r.dados.extrato?.length === 1 && r.dados.extrato[0].valor === 1000);

// ---- Fase 2: Pix ----
const cpf2 = gerarCpf();
r = await chamar('POST', '/auth/cadastro', { nome: 'Beltrana de Teste', cpf: cpf2, email: `b${Date.now()}@exemplo.com`, senha: '1234' });
const token2 = r.dados.token;

r = await chamar('POST', '/pix/chaves', { tipo: 'cpf', valor: cpf2 }, token2);
confere('cadastrar chave CPF', r.status === 201);
r = await chamar('POST', '/pix/chaves', { tipo: 'cpf', valor: cpf2 }, token2);
confere('chave duplicada -> 409', r.status === 409);
r = await chamar('POST', '/pix/chaves', { tipo: 'cpf', valor: cpf2 }, token);
confere('chave CPF usa o CPF do proprio titular', r.status === 201 && r.dados.chave.valor === cpf);
r = await chamar('POST', '/pix/chaves', { tipo: 'aleatoria' }, token);
confere('chave aleatoria', r.status === 201 && r.dados.chave.valor.length === 36);

r = await chamar('GET', `/pix/consulta?chave=${cpf2}`, null, token);
confere('consulta destinatario', r.status === 200 && r.dados.nome === 'Beltrana de Teste');

r = await chamar('POST', '/pix/transferir', { chave: cpf2, valor: 250.5, descricao: 'teste' }, token);
confere('pix de 250,50', r.status === 201 && r.dados.comprovante.saldoApos === 749.5);
r = await chamar('GET', '/contas/me', null, token2);
confere('destino recebeu (saldo 1250,50)', r.dados.conta.saldo === 1250.5);

r = await chamar('POST', '/pix/transferir', { chave: cpf2, valor: 5000 }, token);
confere('saldo insuficiente -> 422', r.status === 422);
r = await chamar('POST', '/pix/transferir', { chave: cpf2, valor: 1700 }, token);
confere('usa cheque especial (saldo -950,50)', r.status === 201 && r.dados.comprovante.saldoApos === -950.5);
r = await chamar('POST', '/pix/transferir', { chave: '00000000000', valor: 1 }, token);
confere('chave inexistente -> 404', r.status === 404);
r = await chamar('POST', '/pix/transferir', { chave: cpf2, valor: -5 }, token);
confere('valor negativo -> 400', r.status === 400);
r = await chamar('GET', '/contas/me/extrato', null, token2);
confere('extrato do destino tem 3 itens', r.dados.extrato.length === 3 && r.dados.extrato[0].valor > 0);

console.log(falhas ?`\n${falhas} falha(s)` : '\nTudo certo!');
process.exitCode = falhas ? 1 : 0;
