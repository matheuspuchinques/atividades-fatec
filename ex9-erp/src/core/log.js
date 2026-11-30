function criarLog(db) {
  const inserir = db.prepare('INSERT INTO logs (usuario_id, usuario_nome, acao, entidade, entidade_id, detalhe, ip) VALUES (?, ?, ?, ?, ?, ?, ?)');
  return function registrar(req, acao, entidade = null, entidadeId = null, detalhe = null, usuarioExplicito = null) {
    const usuario = usuarioExplicito || req.usuario || null;
    inserir.run(usuario ? usuario.id : null, usuario ? usuario.nome : null, acao, entidade, entidadeId, detalhe, req.ip || null);
  };
}

module.exports = { criarLog };
