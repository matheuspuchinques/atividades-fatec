(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Validacao = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
  const CATEGORIAS = ['regular', 'premium', 'vip'];

  const MENSAGENS = {
    obrigatorio: 'Preencha este campo.',
    tamanho_min: 'O texto informado é curto demais.',
    tamanho_max: 'O texto informado é longo demais.',
    email_invalido: 'Informe um e-mail válido, como nome@dominio.com.',
    documento_invalido: 'Informe um CPF ou CNPJ válido.',
    telefone_invalido: 'Informe um telefone com DDD, com 10 ou 11 dígitos.',
    cep_invalido: 'Informe um CEP com 8 dígitos.',
    uf_invalida: 'Informe uma sigla de estado válida, como SP.',
    data_invalida: 'Informe uma data válida.',
    data_futura: 'A data não pode ser futura.',
    categoria_invalida: 'Escolha uma categoria da lista.',
    numero_invalido: 'Informe um número válido.',
    numero_negativo: 'O valor não pode ser negativo.',
    numero_alto: 'O valor informado é alto demais.',
    duplicado: 'Já existe um cliente com este valor.'
  };

  const soDigitos = v => String(v == null ? '' : v).replace(/\D/g, '');
  const limpar = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();

  function cpfValido(valor) {
    const d = soDigitos(valor);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    for (let t = 9; t < 11; t++) {
      let soma = 0;
      for (let i = 0; i < t; i++) soma += Number(d[i]) * (t + 1 - i);
      if (((soma * 10) % 11) % 10 !== Number(d[t])) return false;
    }
    return true;
  }

  function cnpjValido(valor) {
    const d = soDigitos(valor);
    if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
    const digito = n => {
      let soma = 0;
      let peso = n - 7;
      for (let i = 0; i < n; i++) {
        soma += Number(d[i]) * peso--;
        if (peso < 2) peso = 9;
      }
      const resto = soma % 11;
      return resto < 2 ? 0 : 11 - resto;
    };
    return digito(12) === Number(d[12]) && digito(13) === Number(d[13]);
  }

  const documentoValido = v => cpfValido(v) || cnpjValido(v);
  const emailValido = v => v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const cepValido = v => soDigitos(v).length === 8;

  function telefoneValido(v) {
    const d = soDigitos(v);
    return (d.length === 10 || d.length === 11) && d[0] !== '0' && d[1] !== '0';
  }

  function hojeISO() {
    const h = new Date();
    return [h.getFullYear(), String(h.getMonth() + 1).padStart(2, '0'), String(h.getDate()).padStart(2, '0')].join('-');
  }

  function dataValida(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return false;
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]) && s >= '1900-01-01';
  }

  function numero(v) {
    const t = String(v == null ? '' : v).trim().replace(',', '.');
    if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return NaN;
    return Number(t);
  }

  function validarCliente(entrada) {
    const e = entrada || {};
    const erros = {};
    const valores = {};

    const nome = limpar(e.nome);
    if (!nome) erros.nome = 'obrigatorio';
    else if (nome.length < 3) erros.nome = 'tamanho_min';
    else if (nome.length > 100) erros.nome = 'tamanho_max';
    valores.nome = nome;

    const email = limpar(e.email).toLowerCase();
    if (!email) erros.email = 'obrigatorio';
    else if (!emailValido(email)) erros.email = 'email_invalido';
    valores.email = email;

    const documento = soDigitos(e.documento);
    if (!documento) erros.documento = 'obrigatorio';
    else if (!documentoValido(documento)) erros.documento = 'documento_invalido';
    valores.documento = documento;

    const telefone = soDigitos(e.telefone);
    if (telefone && !telefoneValido(telefone)) erros.telefone = 'telefone_invalido';
    valores.telefone = telefone || null;

    const cep = soDigitos(e.cep);
    if (!cep) erros.cep = 'obrigatorio';
    else if (!cepValido(cep)) erros.cep = 'cep_invalido';
    valores.cep = cep;

    const cidade = limpar(e.cidade);
    if (cidade.length > 80) erros.cidade = 'tamanho_max';
    valores.cidade = cidade || null;

    const uf = limpar(e.uf).toUpperCase();
    if (uf && !UFS.includes(uf)) erros.uf = 'uf_invalida';
    valores.uf = uf || null;

    const data = limpar(e.data_nascimento);
    if (!data) erros.data_nascimento = 'obrigatorio';
    else if (!dataValida(data)) erros.data_nascimento = 'data_invalida';
    else if (data > hojeISO()) erros.data_nascimento = 'data_futura';
    valores.data_nascimento = data;

    const categoria = limpar(e.categoria).toLowerCase();
    if (!categoria) erros.categoria = 'obrigatorio';
    else if (!CATEGORIAS.includes(categoria)) erros.categoria = 'categoria_invalida';
    valores.categoria = categoria;

    const bruto = limpar(e.limite_credito);
    const limite = numero(bruto);
    if (bruto === '') erros.limite_credito = 'obrigatorio';
    else if (Number.isNaN(limite)) erros.limite_credito = 'numero_invalido';
    else if (limite < 0) erros.limite_credito = 'numero_negativo';
    else if (limite > 9999999.99) erros.limite_credito = 'numero_alto';
    valores.limite_credito = Number.isNaN(limite) ? bruto : Math.round(limite * 100) / 100;

    return { erros, valores, valido: Object.keys(erros).length === 0 };
  }

  function formatarDocumento(v) {
    const d = soDigitos(v);
    if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
    return d;
  }

  function formatarCep(v) {
    return soDigitos(v).replace(/(\d{5})(\d{3})/, '$1-$2');
  }

  function formatarTelefone(v) {
    const d = soDigitos(v);
    if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    return d;
  }

  return { UFS, CATEGORIAS, MENSAGENS, soDigitos, cpfValido, cnpjValido, documentoValido, emailValido, cepValido, telefoneValido, dataValida, validarCliente, formatarDocumento, formatarCep, formatarTelefone };
});
