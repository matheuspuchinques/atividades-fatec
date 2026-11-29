const { carregarConfig } = require('./src/config');
const { abrirBanco } = require('./src/db');
const { criarApp } = require('./src/app');

const config = carregarConfig();
if (config.jwtSegredo.startsWith('segredo-de-desenvolvimento')) {
  console.warn('Aviso: usando o segredo JWT de desenvolvimento. Defina JWT_SECRET em produção.');
}
const db = abrirBanco(config.arquivoBanco, config, { semente: true });

criarApp(db, config).listen(config.porta, () => {
  console.log('API em http://localhost:' + config.porta);
});
