-- Esquema do banco ficticio (MySQL / MariaDB).
-- Dinheiro sempre em CENTAVOS (BIGINT): sem erro de arredondamento, como o COMP-3 do COBOL.

CREATE DATABASE IF NOT EXISTS banco_estudo
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE banco_estudo;

CREATE TABLE IF NOT EXISTS clientes (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  cpf         CHAR(11)     NOT NULL UNIQUE,
  email       VARCHAR(120) NOT NULL UNIQUE,
  senha_hash  VARCHAR(100) NOT NULL,
  celular         VARCHAR(11) NULL,
  data_nascimento DATE        NULL,
  perfil_uso      VARCHAR(20) NULL,   -- pessoal | salario | inss
  criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Contas comecam no numero 100001 (6 digitos) + digito verificador modulo 11
CREATE TABLE IF NOT EXISTS contas (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cliente_id       INT UNSIGNED NOT NULL,
  agencia          CHAR(4)      NOT NULL DEFAULT '0001',
  numero           VARCHAR(20)  NOT NULL UNIQUE,
  tipo             ENUM('corrente','poupanca') NOT NULL DEFAULT 'corrente',
  saldo_centavos   BIGINT       NOT NULL DEFAULT 0,
  limite_centavos  BIGINT       NOT NULL DEFAULT 100000,   -- cheque especial: R$ 1.000,00
  criado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_contas_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id)
) ENGINE=InnoDB AUTO_INCREMENT=100001;

CREATE TABLE IF NOT EXISTS chaves_pix (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conta_id   INT UNSIGNED NOT NULL,
  tipo       ENUM('cpf','email','telefone','aleatoria') NOT NULL,
  valor      VARCHAR(100) NOT NULL UNIQUE,
  criado_em  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chaves_conta FOREIGN KEY (conta_id) REFERENCES contas(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transacoes (
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo                ENUM('deposito','pix','tarifa') NOT NULL,
  conta_origem_id     INT UNSIGNED NULL,
  conta_destino_id    INT UNSIGNED NULL,
  valor_centavos      BIGINT       NOT NULL CHECK (valor_centavos > 0),
  descricao           VARCHAR(140) NULL,
  criado_em           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_origem (conta_origem_id, criado_em),
  INDEX idx_destino (conta_destino_id, criado_em),
  CONSTRAINT fk_trans_origem  FOREIGN KEY (conta_origem_id)  REFERENCES contas(id),
  CONSTRAINT fk_trans_destino FOREIGN KEY (conta_destino_id) REFERENCES contas(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admins (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  email       VARCHAR(120) NOT NULL UNIQUE,
  senha_hash  VARCHAR(100) NOT NULL,
  criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
