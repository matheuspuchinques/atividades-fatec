const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const pasta = path.join(__dirname, '..', 'db');

function abrirBanco(arquivo, config, opcoes = {}) {
  const db = new Database(arquivo);
  if (arquivo !== ':memory:') db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(pasta, 'schema.sql'), 'utf8'));

  if (opcoes.semente) {
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM clientes').get();
    if (n === 0) db.exec(fs.readFileSync(path.join(pasta, 'seed.sql'), 'utf8'));
  }

  const { total } = db.prepare('SELECT COUNT(*) AS total FROM usuarios').get();
  if (total === 0) {
    db.prepare('INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)').run(
      config.admin.nome,
      config.admin.email.toLowerCase(),
      bcrypt.hashSync(config.admin.senha, 10)
    );
  }
  return db;
}

module.exports = { abrirBanco };
