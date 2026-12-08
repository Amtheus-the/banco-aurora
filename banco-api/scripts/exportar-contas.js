// Passo 1 do fechamento: exporta as contas do MySQL para um arquivo de largura fixa
// (o formato classico que o COBOL le). Uso: node exportar-contas.js <pasta-dados>
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { conectar } from './_conexao.js';

const pasta = process.argv[2] || 'dados';
await mkdir(pasta, { recursive: true });

// COBOL (sem acentos): remove acentos e caracteres estranhos
const limpo = (t) => String(t).normalize('NFD').replace(/[^A-Za-z ]/g, ' ').replace(/\s+/g, ' ').trim();

const conn = await conectar();
try {
  const [contas] = await conn.query(
    `SELECT c.id, c.numero, c.saldo_centavos, cl.nome
       FROM contas c JOIN clientes cl ON cl.id = c.cliente_id ORDER BY c.id`);

  // layout: id 9(6) | numero X(10) | nome X(30) | saldo S9(11) com sinal na frente = 59 colunas
  const linhas = contas.map((c) => {
    const saldo = Number(c.saldo_centavos);
    const sinal = saldo < 0 ? '-' : '+';
    return String(c.id).padStart(6, '0')
      + String(c.numero).padEnd(10).slice(0, 10)
      + limpo(c.nome).padEnd(30).slice(0, 30)
      + sinal + String(Math.abs(saldo)).padStart(11, '0');
  });
  await writeFile(path.join(pasta, 'contas.dat'), linhas.join('\n') + '\n');
  console.log(`Exportadas ${linhas.length} contas para ${path.join(pasta, 'contas.dat')}`);
} finally {
  await conn.end();
}
