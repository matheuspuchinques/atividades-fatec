const express = require('express');
const { exigir } = require('../core/permissoes');
const Validacao = require('../validators/validacao');

function tela(db, { modulo, tituloKey, introKey, previstos, consulta, colunas, vazioKey }) {
  const router = express.Router();
  router.get('/', exigir(modulo, 'ver'), (req, res) => {
    res.render('modulos/inicial', { titulo: req.t(tituloKey), introKey, previstos, colunas, linhas: consulta.all(), vazioKey });
  });
  return router;
}

function criarRotasIniciais(db) {
  return {
    fornecedores: tela(db, {
      modulo: 'fornecedores',
      tituloKey: 'fornecedores.titulo',
      introKey: 'fornecedores.intro',
      previstos: ['fornecedores.previsto.1', 'fornecedores.previsto.2', 'fornecedores.previsto.3'],
      vazioKey: 'comum.semRegistros',
      consulta: db.prepare('SELECT * FROM fornecedores ORDER BY nome COLLATE NOCASE LIMIT 50'),
      colunas: [
        { rotuloKey: 'fornecedores.col.nome', valor: r => r.nome },
        { rotuloKey: 'fornecedores.col.documento', valor: r => Validacao.formatarDocumento(r.documento) },
        { rotuloKey: 'fornecedores.col.cidade', valor: r => (r.cidade ? r.cidade + (r.uf ? ' / ' + r.uf : '') : '-') }
      ]
    }),
    vendas: tela(db, {
      modulo: 'vendas',
      tituloKey: 'vendas.titulo',
      introKey: 'vendas.intro',
      previstos: ['vendas.previsto.1', 'vendas.previsto.2', 'vendas.previsto.3'],
      vazioKey: 'comum.semRegistros',
      consulta: db.prepare('SELECT p.id, p.data, p.status, p.total, c.nome AS cliente FROM pedidos p JOIN clientes c ON c.id = p.cliente_id ORDER BY p.data DESC, p.id DESC LIMIT 30'),
      colunas: [
        { rotuloKey: 'vendas.col.numero', valor: r => '#' + r.id },
        { rotuloKey: 'vendas.col.data', valor: (r, c) => c.fmt.data(r.data) },
        { rotuloKey: 'vendas.col.cliente', valor: r => r.cliente },
        { rotuloKey: 'vendas.col.status', valor: (r, c) => c.t('status.' + r.status), selo: r => r.status },
        { rotuloKey: 'vendas.col.total', num: true, valor: (r, c) => c.fmt.moeda(r.total) }
      ]
    }),
    estoque: tela(db, {
      modulo: 'estoque',
      tituloKey: 'estoque.titulo',
      introKey: 'estoque.intro',
      previstos: ['estoque.previsto.1', 'estoque.previsto.2', 'estoque.previsto.3'],
      vazioKey: 'comum.semRegistros',
      consulta: db.prepare('SELECT p.sku, p.descricao, p.unidade, p.estoque_minimo, COALESCE(e.quantidade, 0) AS quantidade FROM produtos p LEFT JOIN v_estoque e ON e.produto_id = p.id ORDER BY (COALESCE(e.quantidade, 0) <= p.estoque_minimo) DESC, p.descricao COLLATE NOCASE LIMIT 50'),
      colunas: [
        { rotuloKey: 'estoque.col.sku', valor: r => r.sku },
        { rotuloKey: 'estoque.col.descricao', valor: r => r.descricao },
        { rotuloKey: 'estoque.col.quantidade', num: true, valor: (r, c) => c.fmt.numero(r.quantidade) + ' ' + c.t('produtos.unidade.' + r.unidade) },
        { rotuloKey: 'estoque.col.minimo', num: true, valor: (r, c) => c.fmt.numero(r.estoque_minimo) },
        { rotuloKey: 'estoque.col.situacao', valor: (r, c) => c.t(r.quantidade <= r.estoque_minimo ? 'estoque.baixo' : 'estoque.ok'), selo: r => (r.quantidade <= r.estoque_minimo ? 'baixo' : 'ok') }
      ]
    }),
    receber: tela(db, {
      modulo: 'receber',
      tituloKey: 'receber.titulo',
      introKey: 'receber.intro',
      previstos: ['receber.previsto.1', 'receber.previsto.2', 'receber.previsto.3'],
      vazioKey: 'comum.semRegistros',
      consulta: db.prepare('SELECT r.id, r.vencimento, r.descricao, r.valor, r.status, c.nome AS cliente FROM contas_receber r JOIN clientes c ON c.id = r.cliente_id ORDER BY r.vencimento DESC, r.id DESC LIMIT 50'),
      colunas: [
        { rotuloKey: 'financeiro.col.vencimento', valor: (r, c) => c.fmt.data(r.vencimento) },
        { rotuloKey: 'receber.col.cliente', valor: r => r.cliente },
        { rotuloKey: 'financeiro.col.descricao', valor: r => r.descricao },
        { rotuloKey: 'financeiro.col.status', valor: (r, c) => c.t('status.' + r.status), selo: r => r.status },
        { rotuloKey: 'financeiro.col.valor', num: true, valor: (r, c) => c.fmt.moeda(r.valor) }
      ]
    }),
    pagar: tela(db, {
      modulo: 'pagar',
      tituloKey: 'pagar.titulo',
      introKey: 'pagar.intro',
      previstos: ['pagar.previsto.1', 'pagar.previsto.2', 'pagar.previsto.3'],
      vazioKey: 'comum.semRegistros',
      consulta: db.prepare('SELECT p.id, p.vencimento, p.descricao, p.valor, p.status, f.nome AS fornecedor FROM contas_pagar p JOIN fornecedores f ON f.id = p.fornecedor_id ORDER BY p.vencimento DESC, p.id DESC LIMIT 50'),
      colunas: [
        { rotuloKey: 'financeiro.col.vencimento', valor: (r, c) => c.fmt.data(r.vencimento) },
        { rotuloKey: 'pagar.col.fornecedor', valor: r => r.fornecedor },
        { rotuloKey: 'financeiro.col.descricao', valor: r => r.descricao },
        { rotuloKey: 'financeiro.col.status', valor: (r, c) => c.t('status.' + r.status), selo: r => r.status },
        { rotuloKey: 'financeiro.col.valor', num: true, valor: (r, c) => c.fmt.moeda(r.valor) }
      ]
    })
  };
}

module.exports = { criarRotasIniciais };
