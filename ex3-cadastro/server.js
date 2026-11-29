const path = require('path');
const { abrirBanco } = require('./src/db');
const { criarApp } = require('./src/app');

const arquivo = process.env.DB_FILE || path.join(__dirname, 'db', 'clientes.db');
const db = abrirBanco(arquivo, { semente: true });
const porta = Number(process.env.PORT) || 3000;

criarApp(db).listen(porta, () => console.log('Cadastro de clientes em http://localhost:' + porta));
