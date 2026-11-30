const { carregarConfig } = require('./src/config');
const { abrirBanco } = require('./src/db');
const { criarApp } = require('./src/app');

const config = carregarConfig();
if (config.segredoSessao.startsWith('segredo-de-desenvolvimento')) {
  console.warn('Aviso: usando o segredo de sessão de desenvolvimento. Defina SESSION_SECRET em produção.');
}
const db = abrirBanco(config.arquivoBanco, { semente: true });

criarApp(db, config).listen(config.porta, () => console.log('ERP em http://localhost:' + config.porta));
