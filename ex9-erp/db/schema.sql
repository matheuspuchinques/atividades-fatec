CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  perfil TEXT NOT NULL CHECK (perfil IN ('administrador', 'vendedor', 'financeiro')),
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)),
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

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

CREATE TABLE IF NOT EXISTS fornecedores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  documento TEXT NOT NULL UNIQUE CHECK (length(documento) = 14),
  email TEXT,
  telefone TEXT,
  cidade TEXT,
  uf TEXT CHECK (uf IS NULL OR length(uf) = 2),
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)),
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS produtos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL UNIQUE,
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 3 AND 120),
  categoria TEXT NOT NULL CHECK (categoria IN ('alimentos', 'bebidas', 'limpeza', 'outros')),
  unidade TEXT NOT NULL CHECK (unidade IN ('un', 'kg', 'l', 'cx')),
  preco REAL NOT NULL CHECK (preco >= 0),
  estoque_minimo INTEGER NOT NULL DEFAULT 0 CHECK (estoque_minimo >= 0),
  fornecedor_id INTEGER REFERENCES fornecedores (id),
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)),
  criado_em TEXT NOT NULL DEFAULT (datetime('now')),
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pedidos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id INTEGER NOT NULL REFERENCES clientes (id),
  usuario_id INTEGER REFERENCES usuarios (id),
  data TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto', 'faturado', 'cancelado')),
  total REAL NOT NULL DEFAULT 0 CHECK (total >= 0),
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pedido_itens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  produto_id INTEGER NOT NULL REFERENCES produtos (id),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unitario REAL NOT NULL CHECK (preco_unitario >= 0)
);

CREATE TABLE IF NOT EXISTS estoque_movimentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  produto_id INTEGER NOT NULL REFERENCES produtos (id),
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida', 'ajuste')),
  quantidade INTEGER NOT NULL,
  pedido_id INTEGER REFERENCES pedidos (id),
  observacao TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contas_receber (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id INTEGER NOT NULL REFERENCES clientes (id),
  pedido_id INTEGER REFERENCES pedidos (id),
  descricao TEXT NOT NULL,
  vencimento TEXT NOT NULL,
  valor REAL NOT NULL CHECK (valor >= 0),
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'paga', 'cancelada')),
  pago_em TEXT
);

CREATE TABLE IF NOT EXISTS contas_pagar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fornecedor_id INTEGER NOT NULL REFERENCES fornecedores (id),
  descricao TEXT NOT NULL,
  vencimento TEXT NOT NULL,
  valor REAL NOT NULL CHECK (valor >= 0),
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'paga', 'cancelada')),
  pago_em TEXT
);

CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER REFERENCES usuarios (id),
  usuario_nome TEXT,
  acao TEXT NOT NULL,
  entidade TEXT,
  entidade_id INTEGER,
  detalhe TEXT,
  ip TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_clientes_nome ON clientes (nome);
CREATE INDEX IF NOT EXISTS idx_produtos_descricao ON produtos (descricao);
CREATE INDEX IF NOT EXISTS idx_pedidos_cliente ON pedidos (cliente_id);
CREATE INDEX IF NOT EXISTS idx_itens_pedido ON pedido_itens (pedido_id);
CREATE INDEX IF NOT EXISTS idx_movimentos_produto ON estoque_movimentos (produto_id);
CREATE INDEX IF NOT EXISTS idx_receber_status ON contas_receber (status, vencimento);
CREATE INDEX IF NOT EXISTS idx_pagar_status ON contas_pagar (status, vencimento);
CREATE INDEX IF NOT EXISTS idx_logs_criado ON logs (criado_em);

CREATE VIEW IF NOT EXISTS v_estoque AS
SELECT produto_id, SUM(CASE WHEN tipo = 'saida' THEN -quantidade ELSE quantidade END) AS quantidade
FROM estoque_movimentos
GROUP BY produto_id;
