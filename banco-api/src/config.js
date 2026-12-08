import 'dotenv/config';

function obrigatoria(nome) {
  const v = process.env[nome];
  if (!v) throw new Error(`Variavel de ambiente ausente: ${nome} (veja .env.example)`);
  return v;
}

export const config = {
  porta: Number(process.env.PORT || 3000),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'banco_estudo',
  },
  jwtSegredo: obrigatoria('JWT_SECRET'),
  tokenExpira: '8h',
};
