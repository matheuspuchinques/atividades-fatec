const express = require('express');

function criarRotasClientes(controller) {
  const router = express.Router();
  router.get('/', controller.lista);
  router.get('/novo', controller.formNovo);
  router.post('/', controller.criar);
  router.get('/:id/editar', controller.formEditar);
  router.post('/:id/atualizar', controller.atualizar);
  router.post('/:id/excluir', controller.excluir);
  return router;
}

module.exports = { criarRotasClientes };
