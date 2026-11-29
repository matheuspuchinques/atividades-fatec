class ErroApi extends Error {
  constructor(status, codigo, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
    this.detalhes = detalhes;
  }
}

function enviarErro(res, erro) {
  const corpo = { erro: { codigo: erro.codigo, mensagem: erro.message } };
  if (erro.detalhes) corpo.erro.detalhes = erro.detalhes;
  res.status(erro.status).json(corpo);
}

module.exports = { ErroApi, enviarErro };
