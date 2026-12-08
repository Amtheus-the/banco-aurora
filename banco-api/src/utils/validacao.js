// Validacoes e formatacoes usadas pela API

export const soDigitos = (t) => String(t ?? '').replace(/\D/g, '');

// CPF valido pelos dois digitos verificadores
export function cpfValido(cpf) {
  const s = soDigitos(cpf);
  if (s.length !== 11 || /^(\d)\1{10}$/.test(s)) return false;
  const calc = (n) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(s[i]) * (n + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(s[9]) && calc(10) === Number(s[10]);
}

export const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e ?? ''));

// Mesmo calculo do banco.cob: pesos 7..2 da esquerda para a direita, modulo 11
export function digitoConta(id) {
  const d = String(id).padStart(6, '0');
  let soma = 0;
  for (let j = 1; j <= 6; j++) soma += Number(d[j - 1]) * (8 - j);
  const dv = 11 - (soma % 11);
  return dv > 9 ? 0 : dv;
}

export const numeroConta = (id) => `${String(id).padStart(6, '0')}-${digitoConta(id)}`;

// centavos (inteiro) -> reais, so para exibir
export const reais = (centavos) => Number(centavos) / 100;

// Resposta padrao para o app/painel
export function contaParaJson(c) {
  return {
    agencia: c.agencia,
    numero: c.numero,
    tipo: c.tipo,
    saldo: reais(c.saldo_centavos),
    saldoCentavos: Number(c.saldo_centavos),
    limite: reais(c.limite_centavos),
    disponivel: reais(Number(c.saldo_centavos) + Number(c.limite_centavos)),
  };
}
