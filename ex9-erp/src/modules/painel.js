const express = require('express');
const path = require('path');
const { exigir, pode } = require('../core/permissoes');

function criarRotasPainel(db) {
  const q = sql => db.prepare(sql);
  const contagem = (sql, ...p) => q(sql).get(...p).n;
  const consultas = {
    pedidosRecentes: q('SELECT p.id, p.data, p.status, p.total, c.nome AS cliente FROM pedidos p JOIN clientes c ON c.id = p.cliente_id ORDER BY p.data DESC, p.id DESC LIMIT 5'),
    estoqueBaixo: q('SELECT p.sku, p.descricao, p.unidade, p.estoque_minimo, COALESCE(e.quantidade, 0) AS quantidade FROM produtos p LEFT JOIN v_estoque e ON e.produto_id = p.id WHERE COALESCE(e.quantidade, 0) <= p.estoque_minimo ORDER BY quantidade LIMIT 5')
  };

  const dashboard = express.Router();
  dashboard.get('/', exigir('dashboard', 'ver'), (req, res) => {
    const perfil = req.usuario.perfil;
    const indicadores = [];
    const adicionar = (modulo, chave, valor, tipo = 'numero', alerta = false) => {
      if (pode(perfil, modulo)) indicadores.push({ chave, valor, tipo, alerta });
    };
    adicionar('clientes', 'clientes', contagem('SELECT COUNT(*) AS n FROM clientes'));
    adicionar('produtos', 'produtos', contagem('SELECT COUNT(*) AS n FROM produtos'));
    adicionar('vendas', 'pedidosAbertos', contagem("SELECT COUNT(*) AS n FROM pedidos WHERE status = 'aberto'"));
    adicionar('vendas', 'faturado', q("SELECT COALESCE(SUM(total), 0) AS n FROM pedidos WHERE status = 'faturado'").get().n, 'moeda');
    adicionar('estoque', 'estoqueBaixo', contagem('SELECT COUNT(*) AS n FROM produtos p LEFT JOIN v_estoque e ON e.produto_id = p.id WHERE COALESCE(e.quantidade, 0) <= p.estoque_minimo'), 'numero', true);
    adicionar('receber', 'aReceber', q("SELECT COALESCE(SUM(valor), 0) AS n FROM contas_receber WHERE status = 'aberta'").get().n, 'moeda');
    adicionar('receber', 'vencidas', contagem("SELECT COUNT(*) AS n FROM contas_receber WHERE status = 'aberta' AND vencimento < date('now')"), 'numero', true);
    adicionar('pagar', 'aPagar', q("SELECT COALESCE(SUM(valor), 0) AS n FROM contas_pagar WHERE status = 'aberta'").get().n, 'moeda');
    res.render('dashboard', {
      titulo: req.t('dashboard.titulo'),
      indicadores,
      pedidos: pode(perfil, 'vendas') ? consultas.pedidosRecentes.all() : null,
      estoqueBaixo: pode(perfil, 'estoque') ? consultas.estoqueBaixo.all() : null
    });
  });

  const logs = express.Router();
  const totalLogs = q('SELECT COUNT(*) AS n FROM logs');
  const listarLogs = q('SELECT * FROM logs ORDER BY id DESC LIMIT ? OFFSET ?');
  logs.get('/', exigir('logs', 'ver'), (req, res) => {
    const limite = 20;
    const total = totalLogs.get().n;
    const totalPaginas = Math.max(1, Math.ceil(total / limite));
    const pagina = Math.min(Math.max(1, Math.floor(Number(req.query.pagina)) || 1), totalPaginas);
    const inicio = Math.max(1, Math.min(pagina - 2, totalPaginas - 4));
    const paginas = [];
    for (let p = inicio; p <= Math.min(totalPaginas, inicio + 4); p++) paginas.push(p);
    res.render('modulos/logs', { titulo: req.t('logs.titulo'), itens: listarLogs.all(limite, (pagina - 1) * limite), total, pagina, totalPaginas, paginas, link: p => '?pagina=' + p });
  });

  const ferramentas = express.Router();
  ferramentas.get('/calculadora', exigir('ferramentas', 'ver'), (req, res) => {
    res.render('modulos/calculadora', { titulo: req.t('calculadora.titulo') });
  });
  ferramentas.get('/calculadora.html', exigir('ferramentas', 'ver'), (req, res) => {
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'self'");
    res.sendFile(path.join(__dirname, '..', 'privado', 'calculadora.html'));
  });

  return { dashboard, logs, ferramentas };
}

module.exports = { criarRotasPainel };
