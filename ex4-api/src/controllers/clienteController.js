const Validacao = require('../validators/validacao');
const { ErroApi } = require('../erros');
const { COLUNAS } = require('../models/clienteModel');

const { MENSAGENS, validarCliente } = Validacao;

function mensagens(erros) {
  return Object.fromEntries(Object.entries(erros).map(([campo, codigo]) => [campo, MENSAGENS[codigo] || codigo]));
}

function identificador(valor) {
  const n = Number(valor);
  if (!/^\d+$/.test(String(valor)) || !Number.isSafeInteger(n) || n < 1) {
    throw new ErroApi(400, 'ID_INVALIDO', 'O identificador deve ser um número inteiro positivo.');
  }
  return n;
}

function inteiro(valor, nome, padrao, minimo, maximo) {
  if (valor === undefined) return padrao;
  const n = Number(valor);
  if (!/^\d+$/.test(String(valor)) || n < minimo || n > maximo) {
    throw new ErroApi(400, 'PARAMETRO_INVALIDO', `O parâmetro ${nome} deve ser um inteiro entre ${minimo} e ${maximo}.`, { [nome]: `Valor entre ${minimo} e ${maximo}.` });
  }
  return n;
}

function objeto(corpo) {
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
    throw new ErroApi(400, 'CORPO_INVALIDO', 'Envie um objeto JSON no corpo da requisição.');
  }
  return corpo;
}

function criarClienteController(model) {
  const existente = id => {
    const cliente = model.buscarPorId(id);
    if (!cliente) throw new ErroApi(404, 'NAO_ENCONTRADO', `Cliente ${id} não encontrado.`);
    return cliente;
  };

  const validar = dados => {
    const r = validarCliente(dados);
    if (!r.valido) throw new ErroApi(400, 'VALIDACAO', 'Os dados enviados são inválidos.', mensagens(r.erros));
    return r.valores;
  };

  const conflito = campo => new ErroApi(409, 'CONFLITO', 'Já existe um cliente com este valor.', mensagens({ [campo]: 'duplicado' }));

  return {
    listar(req, res) {
      const pagina = inteiro(req.query.pagina, 'pagina', 1, 1, 1000000);
      const limite = inteiro(req.query.limite, 'limite', 10, 1, 100);
      const busca = typeof req.query.busca === 'string' ? req.query.busca : '';
      const r = model.listar({ busca, pagina, limite });
      res.json({ dados: r.itens, paginacao: { pagina: r.pagina, limite: r.limite, total: r.total, totalPaginas: r.totalPaginas } });
    },

    obter(req, res) {
      res.json(existente(identificador(req.params.id)));
    },

    criar(req, res) {
      const valores = validar(objeto(req.body));
      const gravado = model.inserir(valores);
      if (!gravado.ok) throw conflito(gravado.campo);
      res.status(201).location(`/clientes/${gravado.id}`).json(model.buscarPorId(gravado.id));
    },

    substituir(req, res) {
      const id = identificador(req.params.id);
      existente(id);
      const gravado = model.atualizar(id, validar(objeto(req.body)));
      if (!gravado.ok && gravado.campo) throw conflito(gravado.campo);
      res.json(model.buscarPorId(id));
    },

    alterar(req, res) {
      const id = identificador(req.params.id);
      const atual = existente(id);
      const corpo = objeto(req.body);
      const enviados = COLUNAS.filter(c => Object.prototype.hasOwnProperty.call(corpo, c));
      if (enviados.length === 0) {
        throw new ErroApi(400, 'CORPO_INVALIDO', 'Envie ao menos um campo do cliente para alterar.', { campos: COLUNAS.join(', ') });
      }
      const mesclado = Object.fromEntries(COLUNAS.map(c => [c, atual[c]]));
      enviados.forEach(c => {
        mesclado[c] = corpo[c];
      });
      const gravado = model.atualizar(id, validar(mesclado));
      if (!gravado.ok && gravado.campo) throw conflito(gravado.campo);
      res.json(model.buscarPorId(id));
    },

    excluir(req, res) {
      const id = identificador(req.params.id);
      existente(id);
      model.excluir(id);
      res.status(204).end();
    }
  };
}

module.exports = { criarClienteController };
