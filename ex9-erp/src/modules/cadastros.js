const express = require('express');
const Validacao = require('../validators/validacao');
const ValidacaoProduto = require('../validators/validacao-produto');
const { criarModeloCrud, criarCrudController } = require('../core/crud');
const { exigir } = require('../core/permissoes');

const FILTRO_CLIENTES = `(@termo = '' OR nome LIKE @padrao ESCAPE '\\' OR email LIKE @padrao ESCAPE '\\' OR (@digitos <> '' AND documento LIKE @padraoDigitos))`;
const FILTRO_PRODUTOS = `(@termo = '' OR p.sku LIKE @padrao ESCAPE '\\' OR p.descricao LIKE @padrao ESCAPE '\\')`;

const opcoesDe = (lista, prefixo) => lista.map(v => ({ valor: v, rotuloKey: prefixo + v }));

function descritorClientes() {
  return {
    modulo: 'clientes',
    rota: '/clientes',
    entidade: 'clientes',
    validador: 'cliente',
    tituloKey: 'clientes.titulo',
    novoKey: 'clientes.novo',
    editarKey: 'clientes.editar',
    vazioKey: 'clientes.vazio',
    buscaKey: 'clientes.buscar',
    rotuloRegistro: v => v.nome,
    validar: Validacao.validarCliente,
    vazio: { nome: '', email: '', documento: '', telefone: '', cep: '', cidade: '', uf: '', data_nascimento: '', categoria: 'regular', limite_credito: '' },
    colunas: [
      { rotuloKey: 'clientes.col.nome', valor: r => r.nome },
      { rotuloKey: 'clientes.col.documento', valor: r => Validacao.formatarDocumento(r.documento) },
      { rotuloKey: 'clientes.col.cidade', valor: r => (r.cidade ? r.cidade + (r.uf ? ' / ' + r.uf : '') : '-') },
      { rotuloKey: 'clientes.col.categoria', valor: (r, c) => c.t('categorias.' + r.categoria), selo: r => r.categoria },
      { rotuloKey: 'clientes.col.limite', num: true, valor: (r, c) => c.fmt.moeda(r.limite_credito) }
    ],
    campos: [
      { nome: 'nome', rotuloKey: 'clientes.campo.nome', tipo: 'text', obrigatorio: true, atributos: { maxlength: 100, autocomplete: 'off' } },
      { nome: 'email', rotuloKey: 'clientes.campo.email', tipo: 'email', obrigatorio: true, atributos: { maxlength: 120, autocomplete: 'off' } },
      { nome: 'documento', rotuloKey: 'clientes.campo.documento', tipo: 'text', obrigatorio: true, atributos: { maxlength: 18, inputmode: 'numeric' }, mascara: 'documento', formatarValor: Validacao.formatarDocumento },
      { nome: 'telefone', rotuloKey: 'clientes.campo.telefone', tipo: 'tel', obrigatorio: false, atributos: { maxlength: 15 }, dicaKey: 'comum.opcional', mascara: 'telefone', formatarValor: Validacao.formatarTelefone },
      { nome: 'cep', rotuloKey: 'clientes.campo.cep', tipo: 'text', obrigatorio: true, atributos: { maxlength: 9, inputmode: 'numeric' }, mascara: 'cep', formatarValor: Validacao.formatarCep },
      { nome: 'cidade', rotuloKey: 'clientes.campo.cidade', tipo: 'text', obrigatorio: false, atributos: { maxlength: 80 } },
      { nome: 'uf', rotuloKey: 'clientes.campo.uf', tipo: 'select', obrigatorio: false, opcoes: Validacao.UFS.map(u => ({ valor: u, rotulo: u })), vazioKey: 'comum.selecione' },
      { nome: 'data_nascimento', rotuloKey: 'clientes.campo.nascimento', tipo: 'date', obrigatorio: true, atributos: { min: '1900-01-01' }, comMaximo: true },
      { nome: 'categoria', rotuloKey: 'clientes.campo.categoria', tipo: 'select', obrigatorio: true, opcoes: opcoesDe(Validacao.CATEGORIAS, 'categorias.') },
      { nome: 'limite_credito', rotuloKey: 'clientes.campo.limite', tipo: 'number', obrigatorio: true, atributos: { min: 0, max: 9999999.99, step: 0.01, inputmode: 'decimal' } }
    ]
  };
}

function descritorProdutos() {
  return {
    modulo: 'produtos',
    rota: '/produtos',
    entidade: 'produtos',
    validador: 'produto',
    campoChave: 'fornecedor_id',
    tituloKey: 'produtos.titulo',
    novoKey: 'produtos.novo',
    editarKey: 'produtos.editar',
    vazioKey: 'produtos.vazio',
    buscaKey: 'produtos.buscar',
    rotuloRegistro: v => v.sku + ' - ' + v.descricao,
    validar: ValidacaoProduto.validarProduto,
    vazio: { sku: '', descricao: '', categoria: 'alimentos', unidade: 'un', preco: '', estoque_minimo: '0', fornecedor_id: '' },
    colunas: [
      { rotuloKey: 'produtos.col.sku', valor: r => r.sku },
      { rotuloKey: 'produtos.col.descricao', valor: r => r.descricao },
      { rotuloKey: 'produtos.col.categoria', valor: (r, c) => c.t('produtos.categoria.' + r.categoria) },
      { rotuloKey: 'produtos.col.fornecedor', valor: r => r.fornecedor_nome || '-' },
      { rotuloKey: 'produtos.col.estoque', num: true, valor: (r, c) => c.fmt.numero(r.estoque_atual) + ' ' + c.t('produtos.unidade.' + r.unidade), alerta: r => r.estoque_atual <= r.estoque_minimo },
      { rotuloKey: 'produtos.col.preco', num: true, valor: (r, c) => c.fmt.moeda(r.preco) }
    ],
    campos: [
      { nome: 'sku', rotuloKey: 'produtos.campo.sku', tipo: 'text', obrigatorio: true, atributos: { maxlength: 30, autocomplete: 'off' } },
      { nome: 'descricao', rotuloKey: 'produtos.campo.descricao', tipo: 'text', obrigatorio: true, atributos: { maxlength: 120 }, largo: true },
      { nome: 'categoria', rotuloKey: 'produtos.campo.categoria', tipo: 'select', obrigatorio: true, opcoes: opcoesDe(ValidacaoProduto.CATEGORIAS, 'produtos.categoria.') },
      { nome: 'unidade', rotuloKey: 'produtos.campo.unidade', tipo: 'select', obrigatorio: true, opcoes: opcoesDe(ValidacaoProduto.UNIDADES, 'produtos.unidade.') },
      { nome: 'preco', rotuloKey: 'produtos.campo.preco', tipo: 'number', obrigatorio: true, atributos: { min: 0, max: 9999999.99, step: 0.01, inputmode: 'decimal' } },
      { nome: 'estoque_minimo', rotuloKey: 'produtos.campo.estoqueMinimo', tipo: 'number', obrigatorio: true, atributos: { min: 0, step: 1, inputmode: 'numeric' } },
      {
        nome: 'fornecedor_id',
        rotuloKey: 'produtos.campo.fornecedor',
        tipo: 'select',
        obrigatorio: false,
        vazioKey: 'comum.nenhum',
        opcoes: ({ db }) => db.prepare('SELECT id, nome FROM fornecedores WHERE ativo = 1 ORDER BY nome COLLATE NOCASE').all().map(f => ({ valor: String(f.id), rotulo: f.nome }))
      }
    ]
  };
}

function montarRotas(db, registrar, cfg, modelo) {
  const controller = criarCrudController({ db, modelo, registrar, cfg });
  const router = express.Router();
  router.get('/', exigir(cfg.modulo, 'ver'), controller.lista);
  router.get('/novo', exigir(cfg.modulo, 'escrever'), controller.formNovo);
  router.post('/', exigir(cfg.modulo, 'escrever'), controller.criar);
  router.get('/:id/editar', exigir(cfg.modulo, 'escrever'), controller.formEditar);
  router.post('/:id/atualizar', exigir(cfg.modulo, 'escrever'), controller.atualizar);
  router.post('/:id/excluir', exigir(cfg.modulo, 'escrever'), controller.excluir);
  return router;
}

function criarRotasCadastros(db, registrar) {
  const clientes = descritorClientes();
  const modeloClientes = criarModeloCrud(db, {
    tabela: 'clientes',
    colunas: ['nome', 'email', 'documento', 'telefone', 'cep', 'cidade', 'uf', 'data_nascimento', 'categoria', 'limite_credito'],
    selectLista: 'SELECT *',
    filtro: FILTRO_CLIENTES,
    ordem: 'nome COLLATE NOCASE, id'
  });

  const produtos = descritorProdutos();
  const modeloProdutos = criarModeloCrud(db, {
    tabela: 'produtos',
    campoChave: 'fornecedor_id',
    colunas: ['sku', 'descricao', 'categoria', 'unidade', 'preco', 'estoque_minimo', 'fornecedor_id'],
    selectLista: 'SELECT p.*, f.nome AS fornecedor_nome, COALESCE(e.quantidade, 0) AS estoque_atual',
    fromLista: 'produtos p LEFT JOIN fornecedores f ON f.id = p.fornecedor_id LEFT JOIN v_estoque e ON e.produto_id = p.id',
    filtro: FILTRO_PRODUTOS,
    ordem: 'p.descricao COLLATE NOCASE, p.id'
  });

  return {
    clientes: montarRotas(db, registrar, clientes, modeloClientes),
    produtos: montarRotas(db, registrar, produtos, modeloProdutos)
  };
}

module.exports = { criarRotasCadastros };
