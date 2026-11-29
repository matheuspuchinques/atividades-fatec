const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { ErroApi } = require('./erros');

const HASH_FALSO = bcrypt.hashSync('senha-inexistente', 10);

function criarAutenticacao(db, config) {
  const buscarUsuario = db.prepare('SELECT id, nome, email, senha_hash FROM usuarios WHERE email = ?');
  const tentativas = new Map();

  function limitar(req) {
    const agora = Date.now();
    const chave = req.ip || 'desconhecido';
    const atual = tentativas.get(chave);
    if (!atual || atual.expira < agora) {
      tentativas.set(chave, { contagem: 1, expira: agora + config.limiteLogin.janelaMs });
      return;
    }
    atual.contagem += 1;
    if (atual.contagem > config.limiteLogin.tentativas) {
      throw new ErroApi(429, 'TENTATIVAS_EXCESSIVAS', 'Muitas tentativas de login. Aguarde um minuto e tente novamente.');
    }
  }

  function login(req, res) {
    limitar(req);
    const corpo = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof corpo.email === 'string' ? corpo.email.trim().toLowerCase() : '';
    const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
    const detalhes = {};
    if (!email) detalhes.email = 'Informe o e-mail.';
    if (!senha) detalhes.senha = 'Informe a senha.';
    if (Object.keys(detalhes).length) throw new ErroApi(400, 'VALIDACAO', 'Dados de login inválidos.', detalhes);

    const usuario = buscarUsuario.get(email);
    const confere = bcrypt.compareSync(senha, usuario ? usuario.senha_hash : HASH_FALSO);
    if (!usuario || !confere) throw new ErroApi(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha incorretos.');

    const token = jwt.sign({ sub: String(usuario.id), email: usuario.email }, config.jwtSegredo, {
      algorithm: 'HS256',
      expiresIn: config.jwtExpiraSegundos
    });
    res.json({
      token,
      tipo: 'Bearer',
      expiraEm: config.jwtExpiraSegundos,
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
    });
  }

  function autenticar(req, res, next) {
    const cabecalho = req.get('Authorization') || '';
    const [tipo, token] = cabecalho.split(' ');
    if (tipo !== 'Bearer' || !token) {
      return next(new ErroApi(401, 'NAO_AUTORIZADO', 'Envie o token no cabeçalho Authorization: Bearer <token>.'));
    }
    try {
      req.usuario = jwt.verify(token, config.jwtSegredo, { algorithms: ['HS256'] });
      next();
    } catch (erro) {
      if (erro.name === 'TokenExpiredError') return next(new ErroApi(401, 'TOKEN_EXPIRADO', 'O token expirou. Faça login novamente.'));
      next(new ErroApi(401, 'TOKEN_INVALIDO', 'Token inválido.'));
    }
  }

  return { login, autenticar };
}

module.exports = { criarAutenticacao };
