const express = require('express');

function criarRotasClientes(controller) {
  const router = express.Router();
  router.get('/', controller.listar);
  router.post('/', controller.criar);
  router.get('/:id', controller.obter);
  router.put('/:id', controller.substituir);
  router.patch('/:id', controller.alterar);
  router.delete('/:id', controller.excluir);
  return router;
}

module.exports = { criarRotasClientes };
