// Cliente da API (rotas /admin exigem o token do gerente)
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const sessao = {
  get token() { return sessionStorage.getItem('admin_token'); },
  set token(t) { t ? sessionStorage.setItem('admin_token', t) : sessionStorage.removeItem('admin_token'); },
};

async function chamar(metodo, rota, corpo) {
  let resp;
  try {
    resp = await fetch(BASE + rota, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(sessao.token ? { Authorization: `Bearer ${sessao.token}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new Error('Não foi possível falar com a API. Ela está rodando em ' + BASE + '?');
  }
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const erro = new Error(dados.erro || `Erro ${resp.status}`);
    erro.status = resp.status;
    throw erro;
  }
  return dados;
}

export const api = {
  login: (email, senha) => chamar('POST', '/auth/admin/login', { email, senha }),
  resumo: () => chamar('GET', '/admin/resumo'),
  contas: ({ busca = '', ordem = 'recente', pagina = 1 }) =>
    chamar('GET', `/admin/contas?busca=${encodeURIComponent(busca)}&ordem=${ordem}&pagina=${pagina}`),
  conta: (id) => chamar('GET', `/admin/contas/${id}`),
  transacoes: (tipo = '') => chamar('GET', `/admin/transacoes?limite=200${tipo ? `&tipo=${tipo}` : ''}`),
};

export const brl = (n) =>
  Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dataHora = (iso) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
