const test = require('node:test');
const assert = require('node:assert/strict');
const { abrirBanco } = require('../src/db');
const { criarApp } = require('../src/app');
const Validacao = require('../src/validators/validacao');

const valido = (extra = {}) => ({
  nome: 'Maria da Silva',
  email: 'maria@exemplo.com',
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

async function iniciar(opcoes = {}) {
  const db = abrirBanco(':memory:', opcoes);
  const servidor = criarApp(db).listen(0);
  await new Promise(r => servidor.once('listening', r));
  const base = 'http://127.0.0.1:' + servidor.address().port;
  const enviar = (caminho, dados) =>
    fetch(base + caminho, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(dados).toString() });
  const obter = caminho => fetch(base + caminho, { redirect: 'manual' });
  return { db, base, enviar, obter, fechar: () => servidor.close() };
}

test('validação de CPF e CNPJ', () => {
  assert.equal(Validacao.cpfValido('529.982.247-25'), true);
  assert.equal(Validacao.cpfValido('529.982.247-24'), false);
  assert.equal(Validacao.cpfValido('111.111.111-11'), false);
  assert.equal(Validacao.cnpjValido('11.222.333/0001-81'), true);
  assert.equal(Validacao.cnpjValido('11.222.333/0001-80'), false);
  assert.equal(Validacao.documentoValido('123'), false);
});

test('validação de campos individuais', () => {
  assert.equal(Validacao.cepValido('13465-000'), true);
  assert.equal(Validacao.cepValido('1346'), false);
  assert.equal(Validacao.telefoneValido('(19) 3456-7890'), true);
  assert.equal(Validacao.telefoneValido('123'), false);
  assert.equal(Validacao.dataValida('2024-02-29'), true);
  assert.equal(Validacao.dataValida('2023-02-29'), false);
  assert.equal(Validacao.emailValido('a@b'), false);
});

test('criar, listar, editar e excluir um cliente', async () => {
  const s = await iniciar();
  try {
    let r = await s.enviar('/clientes', valido());
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('location'), '/clientes?m=criado');
    const salvo = s.db.prepare('SELECT * FROM clientes').get();
    assert.equal(salvo.documento, '52998224725');
    assert.equal(salvo.cep, '13465000');
    assert.equal(salvo.limite_credito, 1500.5);

    r = await s.obter('/clientes?m=criado');
    const html = await r.text();
    assert.match(html, /Maria da Silva/);
    assert.match(html, /Cliente cadastrado com sucesso/);

    r = await s.enviar(`/clientes/${salvo.id}/atualizar`, valido({ nome: 'Maria Souza', categoria: 'vip' }));
    assert.equal(r.status, 303);
    const alterado = s.db.prepare('SELECT * FROM clientes WHERE id = ?').get(salvo.id);
    assert.equal(alterado.nome, 'Maria Souza');
    assert.equal(alterado.categoria, 'vip');

    r = await s.enviar(`/clientes/${salvo.id}/excluir`, {});
    assert.equal(r.headers.get('location'), '/clientes?m=excluido');
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n, 0);
  } finally {
    s.fechar();
  }
});

test('o servidor rejeita dados inválidos mesmo sem a validação do navegador', async () => {
  const s = await iniciar();
  try {
    const r = await s.enviar('/clientes', valido({ nome: '', email: 'x', documento: '123', cep: '1', data_nascimento: '2999-01-01', categoria: 'ouro', limite_credito: '-5', uf: 'ZZ' }));
    assert.equal(r.status, 400);
    const html = await r.text();
    for (const msg of [Validacao.MENSAGENS.obrigatorio, Validacao.MENSAGENS.email_invalido, Validacao.MENSAGENS.documento_invalido, Validacao.MENSAGENS.cep_invalido, Validacao.MENSAGENS.data_futura, Validacao.MENSAGENS.categoria_invalida, Validacao.MENSAGENS.numero_negativo, Validacao.MENSAGENS.uf_invalida]) {
      assert.ok(html.includes(msg), msg);
    }
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n, 0);
  } finally {
    s.fechar();
  }
});

test('documento e e-mail duplicados são recusados com mensagem no campo', async () => {
  const s = await iniciar();
  try {
    await s.enviar('/clientes', valido());
    let r = await s.enviar('/clientes', valido({ email: 'outra@exemplo.com' }));
    assert.equal(r.status, 400);
    assert.match(await r.text(), /Já existe um cliente com este valor/);
    r = await s.enviar('/clientes', valido({ documento: '11.222.333/0001-81' }));
    assert.equal(r.status, 400);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n, 1);
  } finally {
    s.fechar();
  }
});

test('pesquisa e paginação', async () => {
  const s = await iniciar({ semente: true });
  try {
    const total = s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n;
    assert.ok(total > 10);
    let html = await (await s.obter('/clientes')).text();
    assert.equal((html.match(/<tr>/g) || []).length - 1, 10);
    assert.match(html, /aria-label="Página 2"/);
    html = await (await s.obter('/clientes?pagina=3')).text();
    assert.equal((html.match(/<tr>/g) || []).length - 1, total - 20);
    html = await (await s.obter('/clientes?busca=Padaria')).text();
    assert.match(html, /Padaria Pão Quente ME/);
    assert.match(html, /1 cliente encontrado/);
    const doc = s.db.prepare('SELECT documento FROM clientes WHERE nome LIKE ?').get('Mariana%').documento;
    html = await (await s.obter('/clientes?busca=' + encodeURIComponent(Validacao.formatarDocumento(doc)))).text();
    assert.match(html, /Mariana Costa/);
  } finally {
    s.fechar();
  }
});

test('consultas parametrizadas resistem a SQL Injection', async () => {
  const s = await iniciar({ semente: true });
  try {
    const antes = s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n;
    for (const busca of ["' OR '1'='1", "'; DROP TABLE clientes; --", '%', '_']) {
      const r = await s.obter('/clientes?busca=' + encodeURIComponent(busca));
      assert.equal(r.status, 200);
      const html = await r.text();
      assert.match(html, /0 clientes encontrados/);
    }
    const r = await s.enviar('/clientes', valido({ nome: "Robert'); DROP TABLE clientes;--" }));
    assert.equal(r.status, 303);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM clientes').get().n, antes + 1);
  } finally {
    s.fechar();
  }
});

test('a saída HTML escapa conteúdo digitado pelo usuário', async () => {
  const s = await iniciar();
  try {
    await s.enviar('/clientes', valido({ nome: '<script>alert(1)</script>' }));
    const html = await (await s.obter('/clientes')).text();
    assert.ok(!html.includes('<script>alert(1)</script>'));
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  } finally {
    s.fechar();
  }
});

test('identificadores inexistentes ou inválidos voltam para a lista com aviso', async () => {
  const s = await iniciar();
  try {
    for (const caminho of ['/clientes/999/editar', '/clientes/abc/editar']) {
      const r = await s.obter(caminho);
      assert.equal(r.status, 303);
      assert.equal(r.headers.get('location'), '/clientes?m=inexistente');
    }
    const r = await s.enviar('/clientes/999/excluir', {});
    assert.equal(r.headers.get('location'), '/clientes?m=inexistente');
    assert.equal((await s.obter('/rota-inexistente')).status, 404);
  } finally {
    s.fechar();
  }
});
