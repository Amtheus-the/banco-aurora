# Banco Aurora — banco digital de estudo (COBOL + Node.js + MySQL + React Native + React)

Projeto de estudo que simula um banco digital completo: app mobile, painel web do gerente, API com banco de dados real e um fechamento mensal escrito em **COBOL**.

> **Aviso:** projeto 100% fictício, feito para aprender. "Banco Aurora" não existe, todo o dinheiro é de mentira e os dados de demonstração são inventados. Nenhuma relação com instituições financeiras reais. Não use dados pessoais reais.

## Arquitetura

```
 App mobile (React Native / Expo) ──┐
                                    ├──►  API REST (Node.js + Express) ──►  MySQL
 Painel do gerente (React + Vite) ──┘             ▲
                                                  │ exporta contas / importa lançamentos
                          Fechamento mensal em COBOL (GnuCOBOL)
```

| Pasta | O que é |
|---|---|
| `banco-api/` | API REST: cadastro, login (JWT), contas, extrato, chaves Pix, transferência Pix, rotas do gerente |
| `app-banco/` | App do cliente (React Native + Expo): abrir conta, login, saldo, extrato, chaves Pix, Pix, comprovante em PDF |
| `painel-admin/` | Painel web do gerente (React): visão geral, contas com busca, detalhe da conta, transações |
| `fechamento-cobol/` | Fechamento mensal em COBOL: rendimento e juros do cheque especial |
| `banco.cob` | Primeiro estudo em COBOL: simulação de um banco em lote (arquivos indexados, COMP-3, dígito verificador) |

## O que o projeto demonstra

- **Pix de verdade entre contas do sistema**: débito, crédito e registro acontecem numa única *transação de banco de dados*; as contas são travadas em ordem fixa para evitar *deadlock*; regra de saldo + cheque especial.
- **Dinheiro em centavos inteiros** (`BIGINT`), nunca em `float`.
- **Segurança básica**: senhas com *bcrypt*, autenticação JWT com papéis (`cliente` / `admin`), validação de CPF, CPF mascarado no painel, mensagens de erro que não revelam se uma conta existe, segredos só no `.env`.
- **Integração moderna + legado**: o COBOL lê um arquivo de largura fixa exportado do MySQL, calcula tudo com aritmética decimal e o resultado volta ao banco de forma **idempotente** (rodar duas vezes o mesmo mês não lança duas vezes).
- Dígito verificador da conta com o mesmo algoritmo (módulo 11) no COBOL e na API.

## Como rodar

Pré-requisitos: Node.js 20+, MySQL/MariaDB (por exemplo o do XAMPP), [GnuCOBOL](https://gnucobol.sourceforge.io/) para o fechamento, Expo Go no celular para o app.

### 1. API e banco de dados

```powershell
cd banco-api
npm install
copy .env.example .env      # edite: senha do MySQL, JWT_SECRET e ADMIN_SENHA
npm run db:setup            # cria o banco, as tabelas e o administrador
npm run db:demo -- --confirmar   # (opcional) dados de demonstração — APAGA os dados atuais
npm start                   # http://localhost:3000
npm run test:api            # testes de ponta a ponta (com a API rodando)
```

### 2. Painel do gerente

```powershell
cd painel-admin
npm install
npm run dev                 # http://localhost:5173
```

Login: e-mail e senha definidos em `ADMIN_EMAIL` / `ADMIN_SENHA` no `.env` da API.

### 3. App mobile

```powershell
cd app-banco
npm install
# em api.js, ajuste API_URL para o IP do seu PC na rede Wi-Fi
npx expo start --tunnel
```

Escaneie o QR code com o Expo Go (celular na mesma rede do PC). Contas de demonstração: agência `0001`, conta `100001-2` etc., senha `1234`.

### 4. Fechamento mensal em COBOL

```powershell
cd fechamento-cobol
.\fechar-mes.cmd 2026-12            # simula e mostra o relatório
.\fechar-mes.cmd 2026-12 aplicar    # lança no banco de dados
```

Exemplo de saída do programa COBOL:

```
CONTA      TITULAR                           SALDO   LANCAMENTO         VALOR
100001-2   Ana Beatriz Lima                  1.650,00   RENDIMENTO        14,85
100002-0   Carlos Eduardo Souza               -794,40   JUROS             63,55
...
Rendimentos creditados                    7             79,15
Juros de cheque especial cobrados         1             63,55
```

## API (resumo)

| Método e rota | Descrição |
|---|---|
| `POST /auth/cadastro` | Abre conta (nome, CPF, e-mail, senha) |
| `POST /auth/login` | Login por agência + conta, ou CPF |
| `GET /contas/me`, `/contas/me/extrato` | Saldo, limite, chaves e extrato |
| `GET/POST/DELETE /pix/chaves` | Gerencia chaves Pix (CPF, e-mail, celular, aleatória) |
| `GET /pix/consulta?chave=` | Consulta o destinatário |
| `POST /pix/transferir` | Transferência Pix entre contas |
| `POST /auth/admin/login` | Login do gerente |
| `GET /admin/resumo`, `/admin/contas`, `/admin/contas/:id`, `/admin/transacoes` | Painel do gerente (exige papel `admin`) |

## Próximos passos possíveis

TED e pagamento de boletos ligados ao banco, extrato em PDF, bloqueio de conta pelo gerente, limite diário de Pix, testes automatizados com banco isolado, deploy (API + painel) em nuvem.

## Licença

Uso educacional.
