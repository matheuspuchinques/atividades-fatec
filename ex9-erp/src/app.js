const path = require('path');
const express = require('express');
const session = require('express-session');
const { middlewareI18n, trocarIdioma } = require('./core/i18n');
const { criarLog } = require('./core/log');
const { criarAutenticacao } = require('./core/auth');
const { menuDoPerfil } = require('./core/permissoes');
const { criarRotasCadastros } = require('./modules/cadastros');
const { criarRotasIniciais } = require('./modules/iniciais');
const { criarRotasPainel } = require('./modules/painel');

const CODIGOS_ERRO = [
  'obrigatorio', 'tamanho_min', 'tamanho_max', 'email_invalido', 'documento_invalido', 'telefone_invalido', 'cep_invalido', 'uf_invalida', 'data_invalida', 'data_futura',
  'categoria_invalida', 'numero_invalido', 'numero_negativo', 'numero_alto', 'duplicado', 'sku_invalido', 'unidade_invalida', 'inteiro_invalido', 'fornecedor_invalido'
];

const POLITICA = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-src 'self'; form-action 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'";

function criarApp(db, config) {
  const app = express();
  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.locals.codigosErro = CODIGOS_ERRO;

  app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy', POLITICA);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(
    session({
      name: 'erp.sid',
      secret: config.segredoSessao,
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax', secure: config.cookieSeguro, maxAge: config.sessaoMinutos * 60000 }
    })
  );
  app.use(middlewareI18n);

  const registrar = criarLog(db);
  const auth = criarAutenticacao(db, config, registrar);
  app.use(auth.carregarUsuario);
  app.use((req, res, next) => {
    res.locals.menu = req.usuario ? menuDoPerfil(req.usuario.perfil) : [];
    res.locals.caminho = req.path;
    res.locals.urlAtual = req.originalUrl;
    res.locals.semMenu = false;
    next();
  });
  app.use(auth.verificarCsrf);

  app.get('/idioma/:codigo', trocarIdioma);
  app.get('/login', auth.formLogin);
  app.post('/login', auth.entrar);
  app.post('/logout', auth.exigirLogin, auth.sair);
  app.get('/', (req, res) => res.redirect(303, req.usuario ? '/dashboard' : '/login'));

  app.use(auth.exigirLogin);

  const painel = criarRotasPainel(db);
  const cadastros = criarRotasCadastros(db, registrar);
  const iniciais = criarRotasIniciais(db);
  app.use('/dashboard', painel.dashboard);
  app.use('/clientes', cadastros.clientes);
  app.use('/produtos', cadastros.produtos);
  app.use('/fornecedores', iniciais.fornecedores);
  app.use('/vendas', iniciais.vendas);
  app.use('/estoque', iniciais.estoque);
  app.use('/financeiro/receber', iniciais.receber);
  app.use('/financeiro/pagar', iniciais.pagar);
  app.use('/logs', painel.logs);
  app.use('/ferramentas', painel.ferramentas);

  app.use((req, res) => {
    res.status(404).render('erro', { titulo: req.t('erros.naoEncontrada.titulo'), mensagem: req.t('erros.naoEncontrada.texto'), codigo: 404 });
  });

  app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro);
    console.error(erro);
    res.status(500).render('erro', { titulo: req.t('erros.interno.titulo'), mensagem: req.t('erros.interno.texto'), codigo: 500 });
  });

  return app;
}

module.exports = { criarApp };
