// Cliente da API do banco (banco-api). O celular precisa estar na MESMA rede Wi-Fi do PC.
// Se o IP do PC mudar, e so trocar aqui.
export const API_URL = 'http://192.168.15.7:3000';

let token = null;
export const setToken = (t) => { token = t; };

async function chamar(metodo, rota, corpo) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  let resp;
  try {
    resp = await fetch(API_URL + rota, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: ctrl.signal,
    });
  } catch (e) {
    console.log('[API][ERRO REDE]', metodo, rota, e?.message);
    const erro = new Error('Sem conexão com o servidor. Confira se a API está rodando no PC e se o celular está na mesma rede Wi-Fi.');
    erro.rede = true;
    throw erro;
  } finally {
    clearTimeout(timer);
  }
  let dados = {};
  try { dados = await resp.json(); } catch { /* resposta sem corpo */ }
  if (!resp.ok) {
    console.log('[API][ERRO]', metodo, rota, resp.status, dados?.erro);
    const erro = new Error(dados?.erro || `Erro ${resp.status}`);
    erro.status = resp.status;
    throw erro;
  }
  return dados;
}

export const api = {
  login: (agencia, conta, senha) => chamar('POST', '/auth/login', { agencia, conta, senha }),
  cadastro: (dados) => chamar('POST', '/auth/cadastro', dados),
  minhaConta: () => chamar('GET', '/contas/me'),
  extrato: () => chamar('GET', '/contas/me/extrato?limite=100'),
  chaves: () => chamar('GET', '/pix/chaves'),
  criarChave: (tipo, valor) => chamar('POST', '/pix/chaves', { tipo, valor }),
  excluirChave: (id) => chamar('DELETE', `/pix/chaves/${id}`),
  consultarChave: (chave) => chamar('GET', `/pix/consulta?chave=${encodeURIComponent(chave)}`),
  transferirPix: (chave, valor, descricao) => chamar('POST', '/pix/transferir', { chave, valor, descricao }),
};
