const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { carregarConfig } = require('../src/config');
const { abrirBanco } = require('../src/db');
const { criarApp } = require('../src/app');

const cliente = (extra = {}) => ({
  nome: 'Maria da Silva',
  email: 'maria@exemplo.com',
  documento: '529.982.247-25',
  telefone: '(19) 98765-4321',
  cep: '13465-000',
  cidade: 'Americana',
  uf: 'SP',
  data_nascimento: '1990-05-17',
  categoria: 'premium',
  limite_credito: 1500.5,
  ...extra
});

async function iniciar(opcoes = {}) {
  const config = carregarConfig({ arquivoBanco: ':memory:', jwtSegredo: 'segredo-de-teste', ...opcoes.config });
  const db = abrirBanco(':memory:', config, { semente: opcoes.semente });
  const servidor = criarApp(db, config).listen(0);
  await new Promise(r => servidor.once('listening', r));
  const base = 'http://127.0.0.1:' + servidor.address().port;

  const chamar = async (metodo, caminho, { corpo, token, cabecalhos, bruto } = {}) => {
    const h = { ...(cabecalhos || {}) };
    if (token) h.Authorization = 'Bearer ' + token;
    let body;
    if (bruto !== undefined) {
      body = bruto;
      h['Content-Type'] = 'application/json';
    } else if (corpo !== undefined) {
      body = JSON.stringify(corpo);
      h['Content-Type'] = 'application/json';
    }
    const r = await fetch(base + caminho, { method: metodo, headers: h, body });
    const texto = await r.text();
    return { status: r.status, headers: r.headers, json: texto ? JSON.parse(texto) : null };
  };

  const entrar = async () => (await chamar('POST', '/auth/login', { corpo: { email: config.admin.email, senha: config.admin.senha } })).json.token;
  return { db, config, base, chamar, entrar, fechar: () => servidor.close() };
}

test('login devolve token JWT e rejeita credenciais erradas', async () => {
  const s = await iniciar();
  try {
    let r = await s.chamar('POST', '/auth/login', { corpo: { email: 'admin@fatec.local', senha: 'admin123' } });
    assert.equal(r.status, 200);
    assert.equal(r.json.tipo, 'Bearer');
    assert.ok(r.json.token.split('.').length === 3);
    r = await s.chamar('POST', '/auth/login', { corpo: { email: 'admin@fatec.local', senha: 'errada' } });
    assert.equal(r.status, 401);
    assert.equal(r.json.erro.codigo, 'CREDENCIAIS_INVALIDAS');
    r = await s.chamar('POST', '/auth/login', { corpo: {} });
    assert.equal(r.status, 400);
    assert.ok(r.json.erro.detalhes.email && r.json.erro.detalhes.senha);
  } finally {
    s.fechar();
  }
});

test('rotas de clientes exigem token válido', async () => {
  const s = await iniciar();
  try {
    let r = await s.chamar('GET', '/clientes');
    assert.equal(r.status, 401);
    assert.equal(r.json.erro.codigo, 'NAO_AUTORIZADO');
    r = await s.chamar('GET', '/clientes', { token: 'lixo' });
    assert.equal(r.json.erro.codigo, 'TOKEN_INVALIDO');
    const expirado = jwt.sign({ sub: '1' }, 'segredo-de-teste', { expiresIn: -10 });
    r = await s.chamar('GET', '/clientes', { token: expirado });
    assert.equal(r.status, 401);
    assert.equal(r.json.erro.codigo, 'TOKEN_EXPIRADO');
    const outroSegredo = jwt.sign({ sub: '1' }, 'outro');
    r = await s.chamar('GET', '/clientes', { token: outroSegredo });
    assert.equal(r.json.erro.codigo, 'TOKEN_INVALIDO');
    const semAssinatura = jwt.sign({ sub: '1' }, '', { algorithm: 'none' });
    r = await s.chamar('GET', '/clientes', { token: semAssinatura });
    assert.equal(r.status, 401);
  } finally {
    s.fechar();
  }
});

test('ciclo completo: POST, GET, PUT, PATCH e DELETE com status corretos', async () => {
  const s = await iniciar();
  try {
    const token = await s.entrar();
    let r = await s.chamar('POST', '/clientes', { token, corpo: cliente() });
    assert.equal(r.status, 201);
    const id = r.json.id;
    assert.equal(r.headers.get('location'), `/clientes/${id}`);
    assert.equal(r.json.documento, '52998224725');

    r = await s.chamar('GET', `/clientes/${id}`, { token });
    assert.equal(r.status, 200);
    assert.equal(r.json.nome, 'Maria da Silva');

    r = await s.chamar('PUT', `/clientes/${id}`, { token, corpo: cliente({ nome: 'Maria Souza' }) });
    assert.equal(r.status, 200);
    assert.equal(r.json.nome, 'Maria Souza');

    r = await s.chamar('PATCH', `/clientes/${id}`, { token, corpo: { categoria: 'vip', limite_credito: '2500,00' } });
    assert.equal(r.status, 200);
    assert.equal(r.json.categoria, 'vip');
    assert.equal(r.json.limite_credito, 2500);
    assert.equal(r.json.nome, 'Maria Souza');

    r = await s.chamar('DELETE', `/clientes/${id}`, { token });
    assert.equal(r.status, 204);
    assert.equal(r.json, null);
    r = await s.chamar('GET', `/clientes/${id}`, { token });
    assert.equal(r.status, 404);
    assert.equal(r.json.erro.codigo, 'NAO_ENCONTRADO');
  } finally {
    s.fechar();
  }
});

test('validação devolve 400 com mensagens por campo e nada é gravado', async () => {
  const s = await iniciar();
  try {
    const token = await s.entrar();
    let r = await s.chamar('POST', '/clientes', { token, corpo: cliente({ nome: '', documento: '123', email: 'x', cep: '1', categoria: 'ouro' }) });
    assert.equal(r.status, 400);
    assert.equal(r.json.erro.codigo, 'VALIDACAO');
    for (const campo of ['nome', 'documento', 'email', 'cep', 'categoria']) assert.ok(r.json.erro.detalhes[campo], campo);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n, 0);

    r = await s.chamar('POST', '/clientes', { token, corpo: [1, 2] });
    assert.equal(r.json.erro.codigo, 'CORPO_INVALIDO');
    r = await s.chamar('POST', '/clientes', { token, bruto: '{ quebrado' });
    assert.equal(r.status, 400);
    assert.equal(r.json.erro.codigo, 'JSON_INVALIDO');
    r = await s.chamar('PUT', '/clientes/1', { token, corpo: cliente() });
    assert.equal(r.status, 404);
    r = await s.chamar('GET', '/clientes/abc', { token });
    assert.equal(r.status, 400);
    assert.equal(r.json.erro.codigo, 'ID_INVALIDO');
    r = await s.chamar('GET', '/clientes/0', { token });
    assert.equal(r.status, 400);
  } finally {
    s.fechar();
  }
});

test('PATCH sem campos conhecidos é recusado', async () => {
  const s = await iniciar();
  try {
    const token = await s.entrar();
    const { json } = await s.chamar('POST', '/clientes', { token, corpo: cliente() });
    const r = await s.chamar('PATCH', `/clientes/${json.id}`, { token, corpo: { qualquer: 1 } });
    assert.equal(r.status, 400);
    assert.equal(r.json.erro.codigo, 'CORPO_INVALIDO');
  } finally {
    s.fechar();
  }
});

test('duplicidade de documento ou e-mail devolve 409', async () => {
  const s = await iniciar();
  try {
    const token = await s.entrar();
    await s.chamar('POST', '/clientes', { token, corpo: cliente() });
    let r = await s.chamar('POST', '/clientes', { token, corpo: cliente({ email: 'outro@exemplo.com' }) });
    assert.equal(r.status, 409);
    assert.ok(r.json.erro.detalhes.documento);
    r = await s.chamar('POST', '/clientes', { token, corpo: cliente({ documento: '11222333000181' }) });
    assert.equal(r.status, 409);
    assert.ok(r.json.erro.detalhes.email);
  } finally {
    s.fechar();
  }
});

test('listagem com busca e paginação', async () => {
  const s = await iniciar({ semente: true });
  try {
    const token = await s.entrar();
    let r = await s.chamar('GET', '/clientes?limite=5&pagina=2', { token });
    assert.equal(r.status, 200);
    assert.equal(r.json.dados.length, 5);
    assert.equal(r.json.paginacao.pagina, 2);
    assert.equal(r.json.paginacao.total, 28);
    assert.equal(r.json.paginacao.totalPaginas, 6);
    r = await s.chamar('GET', '/clientes?busca=Padaria', { token });
    assert.equal(r.json.dados.length, 1);
    r = await s.chamar('GET', "/clientes?busca=" + encodeURIComponent("'; DROP TABLE clientes; --"), { token });
    assert.equal(r.json.dados.length, 0);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n, 28);
    r = await s.chamar('GET', '/clientes?limite=1000', { token });
    assert.equal(r.status, 400);
    assert.equal(r.json.erro.codigo, 'PARAMETRO_INVALIDO');
    r = await s.chamar('GET', '/clientes?pagina=-1', { token });
    assert.equal(r.status, 400);
  } finally {
    s.fechar();
  }
});

test('CORS: preflight liberado e rota desconhecida em JSON', async () => {
  const s = await iniciar();
  try {
    const r = await fetch(s.base + '/clientes', { method: 'OPTIONS', headers: { Origin: 'http://localhost:5174', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('access-control-allow-origin'), '*');
    assert.match(r.headers.get('access-control-allow-headers'), /authorization/i);
    assert.match(r.headers.get('access-control-allow-methods'), /DELETE/);
    const n = await s.chamar('GET', '/nada');
    assert.equal(n.status, 404);
    assert.equal(n.json.erro.codigo, 'ROTA_NAO_ENCONTRADA');
    assert.equal((await s.chamar('GET', '/saude')).status, 200);
  } finally {
    s.fechar();
  }
});

test('limite de tentativas de login devolve 429', async () => {
  const s = await iniciar({ config: { limiteLogin: { tentativas: 3, janelaMs: 60000 } } });
  try {
    let ultimo;
    for (let i = 0; i < 5; i++) ultimo = await s.chamar('POST', '/auth/login', { corpo: { email: 'a@b.com', senha: 'x' } });
    assert.equal(ultimo.status, 429);
    assert.equal(ultimo.json.erro.codigo, 'TENTATIVAS_EXCESSIVAS');
  } finally {
    s.fechar();
  }
});
