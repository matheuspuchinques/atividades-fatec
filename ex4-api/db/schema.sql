CREATE TABLE IF NOT EXISTS clientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 3 AND 100),
  email TEXT NOT NULL UNIQUE,
  documento TEXT NOT NULL UNIQUE CHECK (length(documento) IN (11, 14)),
  telefone TEXT,
  cep TEXT NOT NULL CHECK (length(cep) = 8),
  cidade TEXT,
  uf TEXT CHECK (uf IS NULL OR length(uf) = 2),
  data_nascimento TEXT NOT NULL,
  categoria TEXT NOT NULL DEFAULT 'regular' CHECK (categoria IN ('regular', 'premium', 'vip')),
  limite_credito REAL NOT NULL DEFAULT 0 CHECK (limite_credito >= 0),
  criado_em TEXT NOT NULL DEFAULT (datetime('now')),
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_clientes_nome ON clientes (nome);

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
