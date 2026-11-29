const path = require('path');
const express = require('express');
const { criarClienteModel } = require('./models/clienteModel');
const { criarClienteController } = require('./controllers/clienteController');
const { criarRotasClientes } = require('./routes/clientes');

function criarApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.get('/js/validacao.js', (req, res) => {
    res.type('application/javascript').sendFile(path.join(__dirname, 'validators', 'validacao.js'));
  });

  app.get('/', (req, res) => res.redirect('/clientes'));
  app.use('/clientes', criarRotasClientes(criarClienteController(criarClienteModel(db))));

  app.use((req, res) => {
    res.status(404).render('erro', { titulo: 'Página não encontrada', mensagem: 'O endereço acessado não existe neste sistema.' });
  });

  app.use((erro, req, res, next) => {
    console.error(erro);
    if (res.headersSent) return next(erro);
    res.status(500).render('erro', { titulo: 'Erro inesperado', mensagem: 'Algo deu errado do nosso lado. Tente novamente em instantes.' });
  });

  return app;
}

module.exports = { criarApp };
