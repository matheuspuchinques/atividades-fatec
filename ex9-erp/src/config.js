const path = require('path');

function carregarConfig(sobrescrever = {}) {
  return {
    porta: Number(process.env.PORT) || 3010,
    arquivoBanco: process.env.DB_FILE || path.join(__dirname, '..', 'db', 'erp.db'),
    segredoSessao: process.env.SESSION_SECRET || 'segredo-de-desenvolvimento-troque-em-producao',
    cookieSeguro: process.env.COOKIE_SECURE === 'true',
    sessaoMinutos: Number(process.env.SESSAO_MINUTOS) || 60,
    limiteLogin: { tentativas: 10, janelaMs: 60000 },
    ...sobrescrever
  };
}

module.exports = { carregarConfig };
