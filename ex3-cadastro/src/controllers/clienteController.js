const Validacao = require('../validators/validacao');

const { MENSAGENS, UFS, CATEGORIAS, validarCliente } = Validacao;

const FLASH = {
  criado: { tipo: 'ok', texto: 'Cliente cadastrado com sucesso.' },
  atualizado: { tipo: 'ok', texto: 'Cliente atualizado com sucesso.' },
  excluido: { tipo: 'ok', texto: 'Cliente excluído com sucesso.' },
  inexistente: { tipo: 'erro', texto: 'Cliente não encontrado. Ele pode já ter sido excluído.' }
};

const ROTULOS_CATEGORIA = { regular: 'Regular', premium: 'Premium', vip: 'VIP' };

const CAMPOS = [
  { nome: 'nome', rotulo: 'Nome completo', tipo: 'text', obrigatorio: true, atributos: { maxlength: 100, autocomplete: 'name' } },
  { nome: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true, atributos: { maxlength: 120, autocomplete: 'email' } },
  { nome: 'documento', rotulo: 'CPF ou CNPJ', tipo: 'text', obrigatorio: true, atributos: { maxlength: 18, inputmode: 'numeric' }, mascara: 'documento' },
  { nome: 'telefone', rotulo: 'Telefone', tipo: 'tel', obrigatorio: false, atributos: { maxlength: 15, autocomplete: 'tel-national' }, dica: 'Opcional. Com DDD.', mascara: 'telefone' },
  { nome: 'cep', rotulo: 'CEP', tipo: 'text', obrigatorio: true, atributos: { maxlength: 9, inputmode: 'numeric', autocomplete: 'postal-code' }, mascara: 'cep' },
  { nome: 'cidade', rotulo: 'Cidade', tipo: 'text', obrigatorio: false, atributos: { maxlength: 80 } },
  { nome: 'uf', rotulo: 'UF', tipo: 'select', obrigatorio: false, opcoes: UFS.map(u => ({ valor: u, rotulo: u })), vazio: 'Selecione' },
  { nome: 'data_nascimento', rotulo: 'Data de nascimento ou fundação', tipo: 'date', obrigatorio: true, atributos: { min: '1900-01-01' }, comMaximo: true },
  { nome: 'categoria', rotulo: 'Categoria', tipo: 'select', obrigatorio: true, opcoes: CATEGORIAS.map(c => ({ valor: c, rotulo: ROTULOS_CATEGORIA[c] })) },
  { nome: 'limite_credito', rotulo: 'Limite de crédito (R$)', tipo: 'number', obrigatorio: true, atributos: { min: 0, max: 9999999.99, step: 0.01, inputmode: 'decimal' } }
];

const VAZIO = { nome: '', email: '', documento: '', telefone: '', cep: '', cidade: '', uf: '', data_nascimento: '', categoria: 'regular', limite_credito: '' };

const moeda = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

function identificador(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function hoje() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

function mensagens(erros) {
  return Object.fromEntries(Object.entries(erros).map(([campo, codigo]) => [campo, MENSAGENS[codigo] || codigo]));
}

function janela(atual, total) {
  const inicio = Math.max(1, Math.min(atual - 2, total - 4));
  const fim = Math.min(total, inicio + 4);
  const paginas = [];
  for (let p = inicio; p <= fim; p++) paginas.push(p);
  return paginas;
}

function criarClienteController(model) {
  const formulario = (res, status, dados) =>
    res.status(status).render('clientes/form', { campos: CAMPOS, hoje: hoje(), cliente: null, ...dados });

  return {
    lista(req, res) {
      const dados = model.listar({ busca: req.query.busca, pagina: req.query.pagina, limite: 10 });
      const link = p => '?' + new URLSearchParams({ ...(dados.busca ? { busca: dados.busca } : {}), pagina: p }).toString();
      res.render('clientes/lista', {
        ...dados,
        titulo: 'Clientes',
        flash: FLASH[req.query.m] || null,
        paginas: janela(dados.pagina, dados.totalPaginas),
        link,
        moeda,
        formatarDocumento: Validacao.formatarDocumento,
        rotulosCategoria: ROTULOS_CATEGORIA
      });
    },

    formNovo(req, res) {
      formulario(res, 200, { titulo: 'Novo cliente', acao: '/clientes', valores: VAZIO, erros: {} });
    },

    criar(req, res) {
      const r = validarCliente(req.body);
      const dados = { titulo: 'Novo cliente', acao: '/clientes', valores: { ...VAZIO, ...(req.body || {}) } };
      if (!r.valido) return formulario(res, 400, { ...dados, erros: mensagens(r.erros) });
      const gravado = model.inserir(r.valores);
      if (!gravado.ok) return formulario(res, 400, { ...dados, erros: mensagens({ [gravado.campo]: 'duplicado' }) });
      res.redirect(303, '/clientes?m=criado');
    },

    formEditar(req, res) {
      const id = identificador(req.params.id);
      const cliente = id && model.buscarPorId(id);
      if (!cliente) return res.redirect(303, '/clientes?m=inexistente');
      formulario(res, 200, { titulo: 'Editar cliente', acao: `/clientes/${id}/atualizar`, valores: cliente, erros: {}, cliente });
    },

    atualizar(req, res) {
      const id = identificador(req.params.id);
      const atual = id && model.buscarPorId(id);
      if (!atual) return res.redirect(303, '/clientes?m=inexistente');
      const r = validarCliente(req.body);
      const dados = { titulo: 'Editar cliente', acao: `/clientes/${id}/atualizar`, valores: { ...atual, ...(req.body || {}) }, cliente: atual };
      if (!r.valido) return formulario(res, 400, { ...dados, erros: mensagens(r.erros) });
      const gravado = model.atualizar(id, r.valores);
      if (!gravado.ok && gravado.campo) return formulario(res, 400, { ...dados, erros: mensagens({ [gravado.campo]: 'duplicado' }) });
      if (!gravado.ok) return res.redirect(303, '/clientes?m=inexistente');
      res.redirect(303, '/clientes?m=atualizado');
    },

    excluir(req, res) {
      const id = identificador(req.params.id);
      const removido = id ? model.excluir(id) : false;
      res.redirect(303, '/clientes?m=' + (removido ? 'excluido' : 'inexistente'));
    }
  };
}

module.exports = { criarClienteController };
