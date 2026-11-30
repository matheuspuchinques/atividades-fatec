(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.ValidacaoProduto = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  const CATEGORIAS = ['alimentos', 'bebidas', 'limpeza', 'outros'];
  const UNIDADES = ['un', 'kg', 'l', 'cx'];

  const limpar = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();

  function numero(v) {
    const t = limpar(v).replace(',', '.');
    if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return NaN;
    return Number(t);
  }

  function validarProduto(entrada) {
    const e = entrada || {};
    const erros = {};
    const valores = {};

    const sku = limpar(e.sku).toUpperCase();
    if (!sku) erros.sku = 'obrigatorio';
    else if (!/^[A-Z0-9][A-Z0-9._-]{1,29}$/.test(sku)) erros.sku = 'sku_invalido';
    valores.sku = sku;

    const descricao = limpar(e.descricao);
    if (!descricao) erros.descricao = 'obrigatorio';
    else if (descricao.length < 3) erros.descricao = 'tamanho_min';
    else if (descricao.length > 120) erros.descricao = 'tamanho_max';
    valores.descricao = descricao;

    const categoria = limpar(e.categoria).toLowerCase();
    if (!categoria) erros.categoria = 'obrigatorio';
    else if (!CATEGORIAS.includes(categoria)) erros.categoria = 'categoria_invalida';
    valores.categoria = categoria;

    const unidade = limpar(e.unidade).toLowerCase();
    if (!unidade) erros.unidade = 'obrigatorio';
    else if (!UNIDADES.includes(unidade)) erros.unidade = 'unidade_invalida';
    valores.unidade = unidade;

    const precoBruto = limpar(e.preco);
    const preco = numero(precoBruto);
    if (precoBruto === '') erros.preco = 'obrigatorio';
    else if (Number.isNaN(preco)) erros.preco = 'numero_invalido';
    else if (preco < 0) erros.preco = 'numero_negativo';
    else if (preco > 9999999.99) erros.preco = 'numero_alto';
    valores.preco = Number.isNaN(preco) ? precoBruto : Math.round(preco * 100) / 100;

    const minimoBruto = limpar(e.estoque_minimo);
    const minimo = numero(minimoBruto);
    if (minimoBruto === '') erros.estoque_minimo = 'obrigatorio';
    else if (Number.isNaN(minimo) || !Number.isInteger(minimo)) erros.estoque_minimo = 'inteiro_invalido';
    else if (minimo < 0) erros.estoque_minimo = 'numero_negativo';
    else if (minimo > 1000000) erros.estoque_minimo = 'numero_alto';
    valores.estoque_minimo = Number.isNaN(minimo) ? minimoBruto : minimo;

    const fornecedorBruto = limpar(e.fornecedor_id);
    if (fornecedorBruto === '') valores.fornecedor_id = null;
    else if (!/^\d+$/.test(fornecedorBruto) || Number(fornecedorBruto) < 1) {
      erros.fornecedor_id = 'fornecedor_invalido';
      valores.fornecedor_id = fornecedorBruto;
    } else valores.fornecedor_id = Number(fornecedorBruto);

    return { erros, valores, valido: Object.keys(erros).length === 0 };
  }

  return { CATEGORIAS, UNIDADES, validarProduto };
});
