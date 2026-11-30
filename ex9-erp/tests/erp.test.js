const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { carregarConfig } = require('../src/config');
const { abrirBanco } = require('../src/db');
const { criarApp } = require('../src/app');

const USUARIOS = {
  admin: ['admin@erp.local', 'admin123'],
  vendedor: ['vendas@erp.local', 'vendas123'],
  financeiro: ['financeiro@erp.local', 'financeiro123']
};

async function iniciar(opcoes = {}) {
  const config = carregarConfig({ arquivoBanco: ':memory:', limiteLogin: { tentativas: 1000, janelaMs: 60000 }, ...opcoes });
  const db = abrirBanco(':memory:', { semente: true });
  const servidor = criarApp(db, config).listen(0);
  await new Promise(r => servidor.once('listening', r));
  const base = 'http://127.0.0.1:' + servidor.address().port;

  function navegador() {
    const jar = new Map();
    const guardar = r => {
      for (const c of r.headers.getSetCookie()) {
        const [par] = c.split(';');
        const [k, ...v] = par.split('=');
        if (v.join('=') === '') jar.delete(k);
        else jar.set(k, v.join('='));
      }
    };
    const req = async (caminho, { metodo = 'GET', corpo, idioma } = {}) => {
      const headers = { cookie: [...jar].map(([k, v]) => k + '=' + v).join('; ') };
      if (idioma) headers['accept-language'] = idioma;
      let body;
      if (corpo) {
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
        body = new URLSearchParams(corpo).toString();
      }
      const r = await fetch(base + caminho, { method: metodo, headers, body, redirect: 'manual' });
      guardar(r);
      return { status: r.status, headers: r.headers, texto: await r.text(), local: r.headers.get('location') };
    };
    const token = async (caminho = '/login') => {
      const r = await req(caminho);
      const m = /name="_csrf" value="([^"]+)"/.exec(r.texto);
      return m && m[1];
    };
    const entrar = async perfil => {
      const csrf = await token('/login');
      return req('/login', { metodo: 'POST', corpo: { _csrf: csrf, email: USUARIOS[perfil][0], senha: USUARIOS[perfil][1] } });
    };
    const enviar = async (caminho, corpo = {}, paginaDoToken = '/dashboard') => {
      const csrf = await token(paginaDoToken);
      return req(caminho, { metodo: 'POST', corpo: { _csrf: csrf, ...corpo } });
    };
    return { req, token, entrar, enviar, jar };
  }

  return { db, config, base, navegador, fechar: () => servidor.close() };
}

const cliente = (extra = {}) => ({
  nome: 'Maria da Silva',
  email: 'maria.nova@teste.com',
  documento: '529.982.247-25',
  telefone: '(19) 98765-4321',
  cep: '13465-000',
  cidade: 'Americana',
  uf: 'SP',
  data_nascimento: '1990-05-17',
  categoria: 'premium',
  limite_credito: '1500,50',
  ...extra
});

const produto = (extra = {}) => ({ sku: 'tst-100', descricao: 'Produto de teste', categoria: 'outros', unidade: 'un', preco: '19,90', estoque_minimo: '5', fornecedor_id: '1', ...extra });

test('sem login, qualquer rota protegida redireciona para /login', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    for (const rota of ['/dashboard', '/clientes', '/produtos', '/financeiro/receber', '/logs', '/ferramentas/calculadora.html']) {
      const r = await n.req(rota);
      assert.equal(r.status, 303, rota);
      assert.equal(r.local, '/login', rota);
    }
    const raiz = await n.req('/');
    assert.equal(raiz.local, '/login');
  } finally {
    s.fechar();
  }
});

test('login: erro com senha errada, sucesso, troca do identificador de sessão e logout', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    const csrf = await n.token('/login');
    const antes = n.jar.get('erp.sid');
    let r = await n.req('/login', { metodo: 'POST', corpo: { _csrf: csrf, email: 'admin@erp.local', senha: 'errada' } });
    assert.equal(r.status, 401);
    assert.match(r.texto, /E-mail ou senha incorretos/);
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM logs WHERE acao = 'login_falha'").get().n, 1);

    r = await n.req('/login', { metodo: 'POST', corpo: { _csrf: await n.token('/login'), email: 'admin@erp.local', senha: 'admin123' } });
    assert.equal(r.status, 303);
    assert.equal(r.local, '/dashboard');
    assert.notEqual(n.jar.get('erp.sid'), antes);
    assert.match((await n.req('/dashboard')).texto, /Administrador/);
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM logs WHERE acao = 'login'").get().n, 1);

    r = await n.enviar('/logout');
    assert.equal(r.local, '/login');
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM logs WHERE acao = 'logout'").get().n, 1);
    assert.equal((await n.req('/dashboard')).status, 303);
  } finally {
    s.fechar();
  }
});

test('cookie de sessão é HttpOnly e SameSite, e há cabeçalhos de segurança', async () => {
  const s = await iniciar();
  try {
    const r = await fetch(s.base + '/login');
    const cookie = r.headers.getSetCookie().find(c => c.startsWith('erp.sid'));
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
    assert.match(r.headers.get('content-security-policy'), /script-src 'self'/);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('x-powered-by'), null);
  } finally {
    s.fechar();
  }
});

test('proteção CSRF: POST sem token ou com token errado é recusado', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('admin');
    let r = await n.req('/clientes', { metodo: 'POST', corpo: cliente() });
    assert.equal(r.status, 403);
    r = await n.req('/clientes', { metodo: 'POST', corpo: { _csrf: 'falso', ...cliente() } });
    assert.equal(r.status, 403);
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM clientes WHERE email = 'maria.nova@teste.com'").get().n, 0);
    const login = await s.navegador().req('/login', { metodo: 'POST', corpo: { email: 'admin@erp.local', senha: 'admin123' } });
    assert.equal(login.status, 403);
  } finally {
    s.fechar();
  }
});

test('limite de tentativas de login devolve 429', async () => {
  const s = await iniciar({ limiteLogin: { tentativas: 3, janelaMs: 60000 } });
  try {
    const n = s.navegador();
    let ultimo;
    for (let i = 0; i < 5; i++) ultimo = await n.req('/login', { metodo: 'POST', corpo: { _csrf: await n.token('/login'), email: 'x@x.com', senha: 'y' } });
    assert.equal(ultimo.status, 429);
  } finally {
    s.fechar();
  }
});

test('controle de acesso por perfil', async () => {
  const s = await iniciar();
  try {
    const regras = {
      admin: { ok: ['/dashboard', '/clientes', '/clientes/novo', '/produtos', '/produtos/novo', '/fornecedores', '/vendas', '/estoque', '/financeiro/receber', '/financeiro/pagar', '/logs', '/ferramentas/calculadora'], negado: [] },
      vendedor: { ok: ['/dashboard', '/clientes', '/clientes/novo', '/produtos', '/vendas', '/estoque', '/ferramentas/calculadora'], negado: ['/produtos/novo', '/fornecedores', '/financeiro/receber', '/financeiro/pagar', '/logs'] },
      financeiro: { ok: ['/dashboard', '/clientes', '/produtos', '/fornecedores', '/financeiro/receber', '/financeiro/pagar', '/ferramentas/calculadora'], negado: ['/clientes/novo', '/produtos/novo', '/vendas', '/estoque', '/logs'] }
    };
    for (const [perfil, { ok, negado }] of Object.entries(regras)) {
      const n = s.navegador();
      await n.entrar(perfil);
      for (const rota of ok) assert.equal((await n.req(rota)).status, 200, `${perfil} ${rota}`);
      for (const rota of negado) {
        const r = await n.req(rota);
        assert.equal(r.status, 403, `${perfil} ${rota}`);
        assert.match(r.texto, /Acesso negado/);
      }
    }
    const fin = s.navegador();
    await fin.entrar('financeiro');
    const r = await fin.enviar('/clientes', cliente());
    assert.equal(r.status, 403);
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM clientes WHERE email = 'maria.nova@teste.com'").get().n, 0);
  } finally {
    s.fechar();
  }
});

test('menu lateral e painel mostram só o que o perfil pode ver', async () => {
  const s = await iniciar();
  try {
    const v = s.navegador();
    await v.entrar('vendedor');
    const painelV = (await v.req('/dashboard')).texto;
    assert.match(painelV, /Pedidos em aberto/);
    assert.doesNotMatch(painelV, /Contas a pagar/);
    assert.doesNotMatch(painelV, /href="\/logs"/);
    const f = s.navegador();
    await f.entrar('financeiro');
    const painelF = (await f.req('/dashboard')).texto;
    assert.match(painelF, /A receber/);
    assert.match(painelF, /A pagar/);
    assert.doesNotMatch(painelF, /Pedidos em aberto/);
    const a = s.navegador();
    await a.entrar('admin');
    const painelA = (await a.req('/dashboard')).texto;
    assert.match(painelA, /href="\/logs"/);
    assert.match(painelA, /Produtos com estoque baixo/);
  } finally {
    s.fechar();
  }
});

test('cadastro de clientes: criar, validar, duplicar, editar e excluir com log', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('vendedor');
    let r = await n.enviar('/clientes', cliente({ nome: '', documento: '123', cep: '1', data_nascimento: '2999-01-01' }), '/clientes/novo');
    assert.equal(r.status, 400);
    assert.match(r.texto, /Informe um CPF ou CNPJ válido/);
    assert.match(r.texto, /A data não pode ser futura/);
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM clientes WHERE email = 'maria.nova@teste.com'").get().n, 0);

    r = await n.enviar('/clientes', cliente(), '/clientes/novo');
    assert.equal(r.status, 303);
    const lista = await n.req('/clientes?busca=Maria+da+Silva');
    assert.match(lista.texto, /Registro cadastrado com sucesso/);
    assert.match(lista.texto, /529\.982\.247-25/);
    const novo = s.db.prepare("SELECT * FROM clientes WHERE email = 'maria.nova@teste.com'").get();
    assert.equal(novo.documento, '52998224725');
    const log = s.db.prepare("SELECT * FROM logs WHERE acao = 'incluir' ORDER BY id DESC LIMIT 1").get();
    assert.equal(log.entidade, 'clientes');
    assert.equal(log.entidade_id, novo.id);
    assert.equal(log.usuario_nome, 'Vera Vendedora');

    r = await n.enviar('/clientes', cliente({ email: 'outro@teste.com' }), '/clientes/novo');
    assert.equal(r.status, 400);
    assert.match(r.texto, /Já existe um registro com este valor/);

    r = await n.enviar(`/clientes/${novo.id}/atualizar`, cliente({ nome: 'Maria Souza', categoria: 'vip' }), `/clientes/${novo.id}/editar`);
    assert.equal(r.status, 303);
    assert.equal(s.db.prepare('SELECT nome, categoria FROM clientes WHERE id = ?').get(novo.id).nome, 'Maria Souza');
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM logs WHERE acao = 'alterar'").get().n, 1);

    r = await n.enviar(`/clientes/${novo.id}/excluir`);
    assert.equal(r.status, 303);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes WHERE id = ?').get(novo.id).n, 0);
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM logs WHERE acao = 'excluir'").get().n, 1);
  } finally {
    s.fechar();
  }
});

test('integridade: cliente e produto usados em pedidos não podem ser excluídos', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('admin');
    const { cliente_id } = s.db.prepare('SELECT cliente_id FROM pedidos LIMIT 1').get();
    let r = await n.enviar(`/clientes/${cliente_id}/excluir`, {}, '/clientes');
    assert.equal(r.status, 303);
    assert.match((await n.req('/clientes')).texto, /este registro está em uso/);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes WHERE id = ?').get(cliente_id).n, 1);
    const { produto_id } = s.db.prepare('SELECT produto_id FROM pedido_itens LIMIT 1').get();
    r = await n.enviar(`/produtos/${produto_id}/excluir`, {}, '/produtos');
    assert.match((await n.req('/produtos')).texto, /este registro está em uso/);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM produtos WHERE id = ?').get(produto_id).n, 1);
    assert.equal(s.db.prepare("SELECT COUNT(*) n FROM logs WHERE acao = 'excluir'").get().n, 0);
  } finally {
    s.fechar();
  }
});

test('cadastro de produtos: validação, fornecedor, estoque exibido, edição e exclusão', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('admin');
    let r = await n.enviar('/produtos', produto({ sku: '!!', preco: '-1', estoque_minimo: '1,5', categoria: 'x' }), '/produtos/novo');
    assert.equal(r.status, 400);
    assert.match(r.texto, /Use letras, números/);
    assert.match(r.texto, /O valor não pode ser negativo/);
    assert.match(r.texto, /Informe um número inteiro/);

    r = await n.enviar('/produtos', produto({ fornecedor_id: '999' }), '/produtos/novo');
    assert.equal(r.status, 400);
    assert.match(r.texto, /Escolha um fornecedor válido/);

    r = await n.enviar('/produtos', produto(), '/produtos/novo');
    assert.equal(r.status, 303);
    const novo = s.db.prepare("SELECT * FROM produtos WHERE sku = 'TST-100'").get();
    assert.equal(novo.preco, 19.9);
    assert.equal(novo.fornecedor_id, 1);

    r = await n.enviar('/produtos', produto(), '/produtos/novo');
    assert.equal(r.status, 400);
    assert.match(r.texto, /Já existe um registro/);

    const lista = (await n.req('/produtos?busca=TST-100')).texto;
    assert.match(lista, /Produto de teste/);
    assert.match(lista, /Distribuidora Campo Belo/);
    assert.match(lista, /R\$\s?19,90/);

    r = await n.enviar(`/produtos/${novo.id}/atualizar`, produto({ preco: '25', descricao: 'Produto alterado' }), `/produtos/${novo.id}/editar`);
    assert.equal(r.status, 303);
    assert.equal(s.db.prepare('SELECT preco FROM produtos WHERE id = ?').get(novo.id).preco, 25);
    r = await n.enviar(`/produtos/${novo.id}/excluir`, {}, '/produtos');
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM produtos WHERE id = ?').get(novo.id).n, 0);

    const estoque = (await n.req('/produtos?busca=Refrigerante')).texto;
    assert.match(estoque, /class="num alerta"/);
  } finally {
    s.fechar();
  }
});

test('pesquisa e paginação do cadastro, com proteção contra SQL Injection', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('admin');
    const total = s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n;
    let html = (await n.req('/clientes')).texto;
    assert.equal((html.match(/<tr>/g) || []).length - 1, 10);
    assert.match(html, /aria-label="Página 2"/);
    html = (await n.req('/clientes?pagina=3')).texto;
    assert.equal((html.match(/<tr>/g) || []).length - 1, total - 20);
    for (const busca of ["' OR '1'='1", "'; DROP TABLE clientes; --", '%']) {
      const r = await n.req('/clientes?busca=' + encodeURIComponent(busca));
      assert.equal(r.status, 200);
      assert.match(r.texto, /1 registros encontrados|0 registros encontrados/);
    }
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n, total);
  } finally {
    s.fechar();
  }
});

test('internacionalização: idioma por cookie, Accept-Language, formatos regionais e redirecionamento seguro', async () => {
  const s = await iniciar();
  try {
    const { data } = s.db.prepare('SELECT data FROM pedidos ORDER BY data DESC, id DESC LIMIT 1').get();
    const [ano, mes, dia] = data.split('-');
    const n = s.navegador();
    await n.entrar('admin');
    assert.match((await n.req('/vendas')).texto, new RegExp(`${dia}/${mes}/${ano}`));
    assert.match((await n.req('/dashboard')).texto, /<html lang="pt-BR">/);

    let r = await n.req('/idioma/en?voltar=/vendas');
    assert.equal(r.status, 303);
    assert.equal(r.local, '/vendas');
    let html = (await n.req('/vendas')).texto;
    assert.match(html, /<html lang="en">/);
    assert.match(html, /Sales orders/);
    assert.match(html, new RegExp(`${mes}/${dia}/${ano}`));
    assert.match((await n.req('/dashboard')).texto, /R\$[\d,]+\.\d{2}/);

    await n.req('/idioma/es');
    html = (await n.req('/dashboard')).texto;
    assert.match(html, /<html lang="es">/);
    assert.match(html, /Hola, Administrador/);
    assert.match((await n.req('/clientes/novo')).texto, /Nombre completo/);

    r = await n.req('/idioma/en?voltar=//evil.com');
    assert.equal(r.local, '/');
    r = await n.req('/idioma/xx');
    assert.equal((await n.req('/dashboard')).texto.includes('<html lang="en">'), true);

    const novo = s.navegador();
    assert.match((await novo.req('/login', { idioma: 'en-US,en;q=0.9' })).texto, /Sign in to the ERP/);
    assert.match((await novo.req('/login', { idioma: 'es-MX' })).texto, /Entrar al ERP/);
    assert.match((await novo.req('/login', { idioma: 'fr-FR' })).texto, /Entrar no ERP/);
  } finally {
    s.fechar();
  }
});

test('mensagens de validação do servidor são traduzidas', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('admin');
    await n.req('/idioma/en');
    const r = await n.enviar('/clientes', cliente({ documento: '123' }), '/clientes/novo');
    assert.equal(r.status, 400);
    assert.match(r.texto, /Enter a valid CPF or CNPJ/);
    assert.match(r.texto, /Fix the highlighted fields/);
  } finally {
    s.fechar();
  }
});

test('registro de ações: administrador vê o log; outros perfis não', async () => {
  const s = await iniciar();
  try {
    const a = s.navegador();
    await a.entrar('admin');
    await a.enviar('/clientes', cliente(), '/clientes/novo');
    const html = (await a.req('/logs')).texto;
    assert.match(html, /Login/);
    assert.match(html, /Inclusão/);
    assert.match(html, /Administrador/);
    const v = s.navegador();
    await v.entrar('vendedor');
    assert.equal((await v.req('/logs')).status, 403);
  } finally {
    s.fechar();
  }
});

test('calculadora do EX8 integrada: página com quadro e arquivo protegido por login', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('vendedor');
    const pagina = (await n.req('/ferramentas/calculadora')).texto;
    assert.match(pagina, /<iframe[^>]+src="\/ferramentas\/calculadora\.html"/);
    const quadro = await n.req('/ferramentas/calculadora.html');
    assert.equal(quadro.status, 200);
    assert.match(quadro.texto, /<title>Calculadora<\/title>/);
    assert.match(quadro.headers.get('content-security-policy'), /script-src 'self' 'unsafe-inline'/);
    const original = fs.readFileSync(path.join(__dirname, '..', '..', 'ex8-calculadora', 'index.html'), 'utf8');
    if (fs.existsSync(path.join(__dirname, '..', '..', 'ex8-calculadora', 'index.html'))) assert.equal(quadro.texto, original);
  } finally {
    s.fechar();
  }
});

test('módulos com telas iniciais listam dados e mostram as funcionalidades previstas', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('admin');
    for (const [rota, texto] of [['/fornecedores', /Cadastro completo com validação de CNPJ/], ['/vendas', /Faturamento e baixa de estoque/], ['/estoque', /Alerta automático de estoque mínimo/], ['/financeiro/receber', /Relatório de inadimplência/], ['/financeiro/pagar', /Previsão de fluxo de caixa/]]) {
      const html = (await n.req(rota)).texto;
      assert.match(html, texto, rota);
      assert.match(html, /Módulo em desenvolvimento/, rota);
      assert.ok((html.match(/<tr>/g) || []).length > 1, rota);
    }
  } finally {
    s.fechar();
  }
});

test('os scripts do navegador são cópias idênticas das regras do servidor', () => {
  const raiz = path.join(__dirname, '..');
  for (const arquivo of ['validacao.js', 'validacao-produto.js']) {
    assert.equal(fs.readFileSync(path.join(raiz, 'public', 'js', arquivo), 'utf8'), fs.readFileSync(path.join(raiz, 'src', 'validators', arquivo), 'utf8'), arquivo);
  }
});

test('páginas inexistentes devolvem 404 traduzido', async () => {
  const s = await iniciar();
  try {
    const n = s.navegador();
    await n.entrar('admin');
    const r = await n.req('/nao-existe');
    assert.equal(r.status, 404);
    assert.match(r.texto, /Página não encontrada/);
    const e = await n.req('/clientes/999/editar');
    assert.equal(e.status, 303);
    assert.match((await n.req('/clientes')).texto, /Registro não encontrado/);
  } finally {
    s.fechar();
  }
});
