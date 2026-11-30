const { pode } = require('./permissoes');

function interpretarErro(erro, tabela) {
  const codigo = String(erro && erro.code);
  if (codigo === 'SQLITE_CONSTRAINT_UNIQUE') {
    const m = new RegExp('UNIQUE constraint failed: ' + tabela + '\\.(\\w+)').exec(erro.message);
    if (m) return { tipo: 'duplicado', campo: m[1] };
  }
  if (codigo === 'SQLITE_CONSTRAINT_FOREIGNKEY') return { tipo: 'chave' };
  return null;
}

function criarModeloCrud(db, cfg) {
  const origem = cfg.fromLista || cfg.tabela;
  const sql = {
    inserir: db.prepare(`INSERT INTO ${cfg.tabela} (${cfg.colunas.join(', ')}) VALUES (${cfg.colunas.map(c => '@' + c).join(', ')})`),
    atualizar: db.prepare(`UPDATE ${cfg.tabela} SET ${cfg.colunas.map(c => c + ' = @' + c).join(', ')}, atualizado_em = datetime('now') WHERE id = @id`),
    excluir: db.prepare(`DELETE FROM ${cfg.tabela} WHERE id = ?`),
    porId: db.prepare(`SELECT * FROM ${cfg.tabela} WHERE id = ?`),
    contar: db.prepare(`SELECT COUNT(*) AS total FROM ${origem} WHERE ${cfg.filtro}`),
    listar: db.prepare(`${cfg.selectLista} FROM ${origem} WHERE ${cfg.filtro} ORDER BY ${cfg.ordem} LIMIT @limite OFFSET @deslocamento`)
  };

  const registro = valores => Object.fromEntries(cfg.colunas.map(c => [c, valores[c] === undefined ? null : valores[c]]));

  const gravar = executar => {
    try {
      return { ok: true, ...executar() };
    } catch (erro) {
      const e = interpretarErro(erro, cfg.tabela);
      if (e && e.tipo === 'duplicado') return { ok: false, campo: e.campo, codigo: 'duplicado' };
      if (e && e.tipo === 'chave') return { ok: false, campo: cfg.campoChave || null, codigo: 'fornecedor_invalido' };
      throw erro;
    }
  };

  return {
    listar({ busca = '', pagina = 1, limite = 10 } = {}) {
      const termo = String(busca).trim().slice(0, 100);
      const digitos = /^[\d.\-\/\s]+$/.test(termo) ? termo.replace(/\D/g, '') : '';
      const filtro = { termo, padrao: '%' + termo.replace(/[\\%_]/g, '\\$&') + '%', digitos, padraoDigitos: '%' + digitos + '%' };
      const { total } = sql.contar.get(filtro);
      const totalPaginas = Math.max(1, Math.ceil(total / limite));
      const atual = Math.min(Math.max(1, Math.floor(Number(pagina)) || 1), totalPaginas);
      const itens = sql.listar.all({ ...filtro, limite, deslocamento: (atual - 1) * limite });
      return { itens, total, pagina: atual, totalPaginas, limite, busca: termo };
    },
    buscarPorId: id => sql.porId.get(id),
    inserir: valores => gravar(() => ({ id: Number(sql.inserir.run(registro(valores)).lastInsertRowid) })),
    atualizar: (id, valores) => gravar(() => ({ alterado: sql.atualizar.run({ ...registro(valores), id }).changes > 0 })),
    excluir(id) {
      try {
        return { ok: sql.excluir.run(id).changes > 0 };
      } catch (erro) {
        const e = interpretarErro(erro, cfg.tabela);
        if (e && e.tipo === 'chave') return { ok: false, emUso: true };
        throw erro;
      }
    }
  };
}

const identificador = valor => {
  const n = Number(valor);
  return /^\d+$/.test(String(valor)) && Number.isSafeInteger(n) && n > 0 ? n : null;
};

function janela(atual, total) {
  const inicio = Math.max(1, Math.min(atual - 2, total - 4));
  const fim = Math.min(total, inicio + 4);
  const paginas = [];
  for (let p = inicio; p <= fim; p++) paginas.push(p);
  return paginas;
}

function hoje() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

function criarCrudController({ db, modelo, registrar, cfg }) {
  const mensagens = (req, erros) => Object.fromEntries(Object.entries(erros).map(([campo, codigo]) => [campo, req.t('erros.' + codigo)]));

  const campos = req => cfg.campos.map(c => ({ ...c, opcoes: typeof c.opcoes === 'function' ? c.opcoes({ db, t: req.t }) : c.opcoes }));

  const flash = (req, tipo, chave) => {
    req.session.flash = { tipo, chave };
  };

  const formulario = (req, res, status, dados) =>
    res.status(status).render('crud/form', { cfg, campos: campos(req), hoje: hoje(), cliente: null, ...dados });

  const raiz = req => pode(req.usuario.perfil, cfg.modulo, 'escrever');

  return {
    lista(req, res) {
      const dados = modelo.listar({ busca: req.query.busca, pagina: req.query.pagina, limite: 10 });
      const link = p => '?' + new URLSearchParams({ ...(dados.busca ? { busca: dados.busca } : {}), pagina: p }).toString();
      res.render('crud/lista', { ...dados, cfg, titulo: req.t(cfg.tituloKey), paginas: janela(dados.pagina, dados.totalPaginas), link, podeEscrever: raiz(req) });
    },

    formNovo(req, res) {
      formulario(req, res, 200, { titulo: req.t(cfg.novoKey), acao: cfg.rota, valores: cfg.vazio, erros: {}, editando: false });
    },

    criar(req, res) {
      const r = cfg.validar(req.body);
      const dados = { titulo: req.t(cfg.novoKey), acao: cfg.rota, valores: { ...cfg.vazio, ...(req.body || {}) }, editando: false };
      if (!r.valido) return formulario(req, res, 400, { ...dados, erros: mensagens(req, r.erros) });
      const gravado = modelo.inserir(r.valores);
      if (!gravado.ok) return formulario(req, res, 400, { ...dados, erros: mensagens(req, { [gravado.campo || cfg.campoChave]: gravado.codigo }) });
      registrar(req, 'incluir', cfg.entidade, gravado.id, cfg.rotuloRegistro(r.valores));
      flash(req, 'ok', 'flash.criado');
      res.redirect(303, cfg.rota);
    },

    formEditar(req, res) {
      const id = identificador(req.params.id);
      const atual = id && modelo.buscarPorId(id);
      if (!atual) {
        flash(req, 'erro', 'flash.inexistente');
        return res.redirect(303, cfg.rota);
      }
      formulario(req, res, 200, { titulo: req.t(cfg.editarKey), acao: `${cfg.rota}/${id}/atualizar`, valores: atual, erros: {}, editando: true });
    },

    atualizar(req, res) {
      const id = identificador(req.params.id);
      const atual = id && modelo.buscarPorId(id);
      if (!atual) {
        flash(req, 'erro', 'flash.inexistente');
        return res.redirect(303, cfg.rota);
      }
      const r = cfg.validar(req.body);
      const dados = { titulo: req.t(cfg.editarKey), acao: `${cfg.rota}/${id}/atualizar`, valores: { ...atual, ...(req.body || {}) }, editando: true };
      if (!r.valido) return formulario(req, res, 400, { ...dados, erros: mensagens(req, r.erros) });
      const gravado = modelo.atualizar(id, r.valores);
      if (!gravado.ok) return formulario(req, res, 400, { ...dados, erros: mensagens(req, { [gravado.campo || cfg.campoChave]: gravado.codigo }) });
      registrar(req, 'alterar', cfg.entidade, id, cfg.rotuloRegistro(r.valores));
      flash(req, 'ok', 'flash.atualizado');
      res.redirect(303, cfg.rota);
    },

    excluir(req, res) {
      const id = identificador(req.params.id);
      const atual = id && modelo.buscarPorId(id);
      if (!atual) {
        flash(req, 'erro', 'flash.inexistente');
        return res.redirect(303, cfg.rota);
      }
      const r = modelo.excluir(id);
      if (r.emUso) flash(req, 'erro', 'flash.emUso');
      else {
        registrar(req, 'excluir', cfg.entidade, id, cfg.rotuloRegistro(atual));
        flash(req, 'ok', 'flash.excluido');
      }
      res.redirect(303, cfg.rota);
    }
  };
}

module.exports = { criarModeloCrud, criarCrudController, identificador };
