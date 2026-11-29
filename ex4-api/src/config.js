function carregarConfig(sobrescrever = {}) {
  return {
    porta: Number(process.env.PORT) || 3000,
    arquivoBanco: process.env.DB_FILE || require('path').join(__dirname, '..', 'db', 'api.db'),
    jwtSegredo: process.env.JWT_SECRET || 'segredo-de-desenvolvimento-troque-em-producao',
    jwtExpiraSegundos: Number(process.env.JWT_EXPIRA_SEGUNDOS) || 3600,
    corsOrigem: process.env.CORS_ORIGIN || '*',
    admin: {
      nome: 'Administrador',
      email: process.env.ADMIN_EMAIL || 'admin@fatec.local',
      senha: process.env.ADMIN_SENHA || 'admin123'
    },
    limiteLogin: { tentativas: 10, janelaMs: 60000 },
    ...sobrescrever
  };
}

module.exports = { carregarConfig };
