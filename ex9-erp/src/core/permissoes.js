const TODOS = ['administrador', 'vendedor', 'financeiro'];

const PERMISSOES = {
  dashboard: { ver: TODOS },
  clientes: { ver: TODOS, escrever: ['administrador', 'vendedor'] },
  produtos: { ver: TODOS, escrever: ['administrador'] },
  fornecedores: { ver: ['administrador', 'financeiro'] },
  vendas: { ver: ['administrador', 'vendedor'] },
  estoque: { ver: ['administrador', 'vendedor'] },
  receber: { ver: ['administrador', 'financeiro'] },
  pagar: { ver: ['administrador', 'financeiro'] },
  logs: { ver: ['administrador'] },
  ferramentas: { ver: TODOS }
};

const MENU = [
  { tituloKey: 'menu.principal', itens: [{ modulo: 'dashboard', rota: '/dashboard', rotuloKey: 'menu.dashboard' }] },
  {
    tituloKey: 'menu.cadastros',
    itens: [
      { modulo: 'clientes', rota: '/clientes', rotuloKey: 'menu.clientes' },
      { modulo: 'produtos', rota: '/produtos', rotuloKey: 'menu.produtos' },
      { modulo: 'fornecedores', rota: '/fornecedores', rotuloKey: 'menu.fornecedores' }
    ]
  },
  { tituloKey: 'menu.vendas', itens: [{ modulo: 'vendas', rota: '/vendas', rotuloKey: 'menu.pedidos' }] },
  { tituloKey: 'menu.estoque', itens: [{ modulo: 'estoque', rota: '/estoque', rotuloKey: 'menu.movimentos' }] },
  {
    tituloKey: 'menu.financeiro',
    itens: [
      { modulo: 'receber', rota: '/financeiro/receber', rotuloKey: 'menu.receber' },
      { modulo: 'pagar', rota: '/financeiro/pagar', rotuloKey: 'menu.pagar' }
    ]
  },
  { tituloKey: 'menu.sistema', itens: [{ modulo: 'logs', rota: '/logs', rotuloKey: 'menu.logs' }, { modulo: 'ferramentas', rota: '/ferramentas/calculadora', rotuloKey: 'menu.calculadora' }] }
];

function pode(perfil, modulo, acao = 'ver') {
  const regra = PERMISSOES[modulo];
  return Boolean(regra && regra[acao] && regra[acao].includes(perfil));
}

function menuDoPerfil(perfil) {
  return MENU.map(g => ({ ...g, itens: g.itens.filter(i => pode(perfil, i.modulo)) })).filter(g => g.itens.length > 0);
}

function exigir(modulo, acao = 'ver') {
  return (req, res, next) => {
    if (pode(req.usuario && req.usuario.perfil, modulo, acao)) return next();
    res.status(403).render('erro', { titulo: req.t('erros.acessoNegado.titulo'), mensagem: req.t('erros.acessoNegado.texto'), codigo: 403 });
  };
}

module.exports = { PERMISSOES, pode, menuDoPerfil, exigir };
