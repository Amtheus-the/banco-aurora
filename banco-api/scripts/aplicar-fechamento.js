// Passo 3 do fechamento: le dados/ajustes.dat (gerado pelo COBOL) e lanca no MySQL.
// Uso: node aplicar-fechamento.js <pasta-dados> AAAA-MM
// Seguro para rodar de novo: nao lanca duas vezes o mesmo mes na mesma conta.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { conectar } from './_conexao.js';

const pasta = process.argv[2] || 'dados';
const ref = process.argv[3];
if (!/^\d{4}-\d{2}$/.test(ref ?? '')) {
  console.error('Uso: node aplicar-fechamento.js <pasta-dados> AAAA-MM');
  process.exit(1);
}

const texto = await readFile(path.join(pasta, 'ajustes.dat'), 'utf8');
// layout do COBOL: id 9(6) | tipo X (R ou J) | valor 9(11) em centavos
const ajustes = texto.split(/\r?\n/).filter(Boolean).map((l) => ({
  contaId: Number(l.slice(0, 6)),
  tipo: l[6],
  centavos: Number(l.slice(7, 18)),
}));

const conn = await conectar();
let aplicados = 0, jaFeitos = 0, totalRend = 0, totalJuros = 0;
try {
  for (const a of ajustes) {
    const rend = a.tipo === 'R';
    const desc = `${rend ? 'Rendimento mensal' : 'Juros do cheque especial'} ${ref} (fechamento COBOL)`;
    await conn.beginTransaction();
    try {
      const [[ja]] = await conn.execute(
        'SELECT COUNT(*) AS n FROM transacoes WHERE descricao = ? AND (conta_destino_id = ? OR conta_origem_id = ?)',
        [desc, a.contaId, a.contaId]);
      if (ja.n > 0) { await conn.rollback(); jaFeitos++; continue; }

      if (rend) {
        await conn.execute('UPDATE contas SET saldo_centavos = saldo_centavos + ? WHERE id = ?', [a.centavos, a.contaId]);
        await conn.execute("INSERT INTO transacoes (tipo, conta_destino_id, valor_centavos, descricao) VALUES ('deposito', ?, ?, ?)", [a.contaId, a.centavos, desc]);
        totalRend += a.centavos;
      } else {
        await conn.execute('UPDATE contas SET saldo_centavos = saldo_centavos - ? WHERE id = ?', [a.centavos, a.contaId]);
        await conn.execute("INSERT INTO transacoes (tipo, conta_origem_id, valor_centavos, descricao) VALUES ('tarifa', ?, ?, ?)", [a.contaId, a.centavos, desc]);
        totalJuros += a.centavos;
      }
      await conn.commit();
      aplicados++;
    } catch (e) {
      await conn.rollback();
      throw e;
    }
  }
  const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  console.log(`Lancamentos aplicados: ${aplicados} (rendimentos ${brl(totalRend)}, juros ${brl(totalJuros)})`);
  if (jaFeitos) console.log(`Ignorados por ja terem sido lancados em ${ref}: ${jaFeitos}`);
} finally {
  await conn.end();
}
