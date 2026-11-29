const express = require('express');
const cors = require('cors');
const { criarClienteModel } = require('./models/clienteModel');
const { criarClienteController } = require('./controllers/clienteController');
const { criarRotasClientes } = require('./routes/clientes');
const { criarAutenticacao } = require('./auth');
const { ErroApi, enviarErro } = require('./erros');

function criarApp(db, config) {
  const app = express();
  app.disable('x-powered-by');

  app.use(
    cors({
      origin: config.corsOrigem === '*' ? '*' : config.corsOrigem.split(',').map(o => o.trim()),
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Location'],
      maxAge: 600
    })
  );
  app.use(express.json({ limit: '100kb' }));

  const auth = criarAutenticacao(db, config);
  const clientes = criarClienteController(criarClienteModel(db));

  app.get('/saude', (req, res) => res.json({ status: 'ok' }));
  app.post('/auth/login', auth.login);
  app.use('/clientes', auth.autenticar, criarRotasClientes(clientes));

  app.use((req, res) => enviarErro(res, new ErroApi(404, 'ROTA_NAO_ENCONTRADA', `Rota ${req.method} ${req.path} não existe.`)));

  app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro);
    if (erro instanceof ErroApi) return enviarErro(res, erro);
    if (erro.type === 'entity.parse.failed') return enviarErro(res, new ErroApi(400, 'JSON_INVALIDO', 'O corpo da requisição não é um JSON válido.'));
    if (erro.type === 'entity.too.large') return enviarErro(res, new ErroApi(413, 'CORPO_GRANDE', 'O corpo da requisição é grande demais.'));
    console.error(erro);
    enviarErro(res, new ErroApi(500, 'ERRO_INTERNO', 'Erro interno do servidor.'));
  });

  return app;
}

module.exports = { criarApp };
