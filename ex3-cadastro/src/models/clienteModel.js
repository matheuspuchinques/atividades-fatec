const COLUNAS = ['nome', 'email', 'documento', 'telefone', 'cep', 'cidade', 'uf', 'data_nascimento', 'categoria', 'limite_credito'];

const FILTRO = `(@termo = ''
  OR nome LIKE @padrao ESCAPE '\\'
  OR email LIKE @padrao ESCAPE '\\'
  OR (@digitos <> '' AND documento LIKE @padraoDigitos))`;

function registro(valores) {
  return Object.fromEntries(COLUNAS.map(c => [c, valores[c] === undefined ? null : valores[c]]));
}

function campoDuplicado(erro) {
  if (erro && String(erro.code).startsWith('SQLITE_CONSTRAINT')) {
    const m = /UNIQUE constraint failed: clientes\.(\w+)/.exec(erro.message);
    if (m) return m[1];
  }
  return null;
}

function criarClienteModel(db) {
  const sql = {
    inserir: db.prepare(`INSERT INTO clientes (${COLUNAS.join(', ')}) VALUES (${COLUNAS.map(c => '@' + c).join(', ')})`),
    atualizar: db.prepare(`UPDATE clientes SET ${COLUNAS.map(c => c + ' = @' + c).join(', ')}, atualizado_em = datetime('now') WHERE id = @id`),
    excluir: db.prepare('DELETE FROM clientes WHERE id = ?'),
    porId: db.prepare('SELECT * FROM clientes WHERE id = ?'),
    contar: db.prepare(`SELECT COUNT(*) AS total FROM clientes WHERE ${FILTRO}`),
    listar: db.prepare(`SELECT * FROM clientes WHERE ${FILTRO} ORDER BY nome COLLATE NOCASE, id LIMIT @limite OFFSET @deslocamento`)
  };

  return {
    listar({ busca = '', pagina = 1, limite = 10 } = {}) {
      const termo = String(busca).trim().slice(0, 100);
      const digitos = /^[\d.\-\/\s]+$/.test(termo) ? termo.replace(/\D/g, '') : '';
      const filtro = {
        termo,
        padrao: '%' + termo.replace(/[\\%_]/g, '\\$&') + '%',
        digitos,
        padraoDigitos: '%' + digitos + '%'
      };
      const { total } = sql.contar.get(filtro);
      const totalPaginas = Math.max(1, Math.ceil(total / limite));
      const atual = Math.min(Math.max(1, Math.floor(Number(pagina)) || 1), totalPaginas);
      const itens = sql.listar.all({ ...filtro, limite, deslocamento: (atual - 1) * limite });
      return { itens, total, pagina: atual, totalPaginas, limite, busca: termo };
    },

    buscarPorId(id) {
      return sql.porId.get(id);
    },

    inserir(valores) {
      try {
        const r = sql.inserir.run(registro(valores));
        return { ok: true, id: Number(r.lastInsertRowid) };
      } catch (erro) {
        const campo = campoDuplicado(erro);
        if (campo) return { ok: false, campo };
        throw erro;
      }
    },

    atualizar(id, valores) {
      try {
        const r = sql.atualizar.run({ ...registro(valores), id });
        return { ok: r.changes > 0, inexistente: r.changes === 0 };
      } catch (erro) {
        const campo = campoDuplicado(erro);
        if (campo) return { ok: false, campo };
        throw erro;
      }
    },

    excluir(id) {
      return sql.excluir.run(id).changes > 0;
    }
  };
}

module.exports = { criarClienteModel, COLUNAS };
