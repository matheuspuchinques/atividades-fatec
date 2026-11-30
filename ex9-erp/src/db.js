const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const pasta = path.join(__dirname, '..', 'db');

function abrirBanco(arquivo, opcoes = {}) {
  const db = new Database(arquivo);
  if (arquivo !== ':memory:') db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(pasta, 'schema.sql'), 'utf8'));
  if (opcoes.semente) {
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM usuarios').get();
    if (n === 0) db.exec(fs.readFileSync(path.join(pasta, 'seed.sql'), 'utf8'));
  }
  return db;
}

module.exports = { abrirBanco };
