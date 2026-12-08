// Cria o banco, as tabelas e o administrador inicial. Pode rodar mais de uma vez.
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ?? '',
  multipleStatements: true,
});

try {
  const sql = await readFile(path.join(aqui, '..', 'sql', 'schema.sql'), 'utf8');
  await conn.query(sql);
  console.log('Banco e tabelas prontos.');

  // migracao: bancos criados antes ganham as colunas novas de clientes
  const novas = [
    ['celular', 'VARCHAR(11) NULL'],
    ['data_nascimento', 'DATE NULL'],
    ['perfil_uso', 'VARCHAR(20) NULL'],
  ];
  for (const [coluna, tipo] of novas) {
    const [[{ n }]] = await conn.query(
      "SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'clientes' AND column_name = ?",
      [coluna]);
    if (n === 0) {
      await conn.query(`ALTER TABLE clientes ADD COLUMN ${coluna} ${tipo}`);
      console.log(`Coluna adicionada: clientes.${coluna}`);
    }
  }

  const email = (process.env.ADMIN_EMAIL || 'admin@banco.local').toLowerCase();
  const senha = process.env.ADMIN_SENHA;
  if (!senha || senha === 'troque-esta-senha') {
    console.log('Admin NAO criado: defina ADMIN_SENHA no .env e rode de novo.');
  } else {
    const [[{ total }]] = await conn.query('SELECT COUNT(*) AS total FROM admins WHERE email = ?', [email]);
    if (total === 0) {
      await conn.query('INSERT INTO admins (nome, email, senha_hash) VALUES (?, ?, ?)', ['Gerente', email, await bcrypt.hash(senha, 10)]);
      console.log(`Administrador criado: ${email} (a senha esta no seu .env)`);
    } else {
      console.log(`Administrador ${email} ja existe.`);
    }
  }
} catch (e) {
  console.error('Falha no setup:', e.code || '', e.message);
  process.exitCode = 1;
} finally {
  await conn.end();
}
