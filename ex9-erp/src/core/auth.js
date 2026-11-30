const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const HASH_FALSO = bcrypt.hashSync('senha-inexistente', 10);

function criarAutenticacao(db, config, registrar) {
  const porEmail = db.prepare('SELECT id, nome, email, senha_hash, perfil FROM usuarios WHERE email = ? AND ativo = 1');
  const porId = db.prepare('SELECT id, nome, email, perfil FROM usuarios WHERE id = ? AND ativo = 1');
  const tentativas = new Map();

  function limitado(req) {
    const agora = Date.now();
    const chave = req.ip || 'desconhecido';
    const atual = tentativas.get(chave);
    if (!atual || atual.expira < agora) {
      tentativas.set(chave, { contagem: 1, expira: agora + config.limiteLogin.janelaMs });
      return false;
    }
    atual.contagem += 1;
    return atual.contagem > config.limiteLogin.tentativas;
  }

  function carregarUsuario(req, res, next) {
    if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
    res.locals.csrf = req.session.csrf;
    res.locals.usuario = null;
    if (req.session.usuarioId) {
      const usuario = porId.get(req.session.usuarioId);
      if (usuario) {
        req.usuario = usuario;
        res.locals.usuario = usuario;
      } else {
        delete req.session.usuarioId;
      }
    }
    const flash = req.session.flash;
    if (flash) {
      res.locals.flash = { tipo: flash.tipo, texto: req.t(flash.chave) };
      delete req.session.flash;
    }
    next();
  }

  function verificarCsrf(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const enviado = req.body && req.body._csrf;
    const esperado = req.session.csrf;
    const a = Buffer.from(String(enviado || ''));
    const b = Buffer.from(String(esperado || ''));
    if (a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b)) return next();
    res.status(403).render('erro', { titulo: req.t('erros.csrf.titulo'), mensagem: req.t('erros.csrf.texto'), codigo: 403 });
  }

  function exigirLogin(req, res, next) {
    if (req.usuario) return next();
    req.session.voltarPara = req.method === 'GET' ? req.originalUrl : null;
    res.redirect(303, '/login');
  }

  function formLogin(req, res) {
    if (req.usuario) return res.redirect(303, '/dashboard');
    res.render('login', { titulo: req.t('login.titulo'), semMenu: true, email: '', erro: null });
  }

  function entrar(req, res) {
    const corpo = req.body || {};
    const email = String(corpo.email || '').trim().toLowerCase();
    const senha = String(corpo.senha || '');
    const falha = chave => {
      res.status(chave === 'login.bloqueado' ? 429 : 401).render('login', { titulo: req.t('login.titulo'), semMenu: true, email, erro: req.t(chave) });
    };
    if (limitado(req)) return falha('login.bloqueado');
    const usuario = email ? porEmail.get(email) : null;
    const confere = bcrypt.compareSync(senha, usuario ? usuario.senha_hash : HASH_FALSO);
    if (!usuario || !confere) {
      registrar(req, 'login_falha', 'usuarios', usuario ? usuario.id : null, 'e-mail: ' + email.slice(0, 120));
      return falha('login.invalido');
    }
    const destino = req.session.voltarPara;
    req.session.regenerate(erro => {
      if (erro) return res.status(500).render('erro', { titulo: req.t('erros.interno.titulo'), mensagem: req.t('erros.interno.texto'), codigo: 500 });
      req.session.usuarioId = usuario.id;
      req.session.csrf = crypto.randomBytes(24).toString('hex');
      registrar(req, 'login', 'usuarios', usuario.id, null, usuario);
      const seguro = destino && destino.startsWith('/') && !destino.startsWith('//') && !destino.includes('\\');
      req.session.save(() => res.redirect(303, seguro ? destino : '/dashboard'));
    });
  }

  function sair(req, res) {
    const usuario = req.usuario;
    if (usuario) registrar(req, 'logout', 'usuarios', usuario.id, null, usuario);
    req.session.destroy(() => {
      res.clearCookie('erp.sid');
      res.redirect(303, '/login');
    });
  }

  return { carregarUsuario, verificarCsrf, exigirLogin, formLogin, entrar, sair };
}

module.exports = { criarAutenticacao };
