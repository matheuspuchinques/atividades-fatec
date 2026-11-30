# Arquitetura do ERP

## Visão geral

Aplicação web em Node.js (Express) com renderização no servidor (EJS), banco SQLite e arquitetura em camadas no padrão MVC, dividida em um **núcleo** (`src/core`) e **módulos** (`src/modules`). O núcleo cuida do que todos os módulos compartilham (login, perfis, idioma, log e CRUD genérico); cada módulo cuida do seu assunto.

```
ex9-erp/
  server.js              ponto de entrada
  src/
    app.js               montagem do Express: segurança, sessão, idioma, login e rotas
    config.js, db.js     configuração e acesso ao banco
    core/                NÚCLEO
      auth.js            login, sessão, proteção CSRF, limite de tentativas
      permissoes.js      matriz de permissões por perfil e menu
      i18n.js            idioma (cookie e Accept-Language) e formatos regionais
      log.js             registro de ações
      crud.js            modelo e controlador genéricos de cadastro (reaproveitados do EX3)
    modules/             MÓDULOS
      cadastros.js       clientes e produtos (cadastros completos)
      iniciais.js        fornecedores, vendas, estoque, contas a receber e a pagar (telas iniciais)
      painel.js          painel (dashboard), registro de ações e ferramentas (calculadora)
    validators/          regras de validação compartilhadas com o navegador
    views/               V do MVC: partials (topo, rodapé), crud, módulos
  public/                CSS (do EX1/EX3), JavaScript do navegador
  locales/               traduções pt-BR, en e es (do EX2)
  db/                    schema.sql e seed.sql
  docs/                  esta documentação e o DER
  tests/                 testes automatizados
```

## Camadas (MVC)

| Camada | Onde | Papel |
|---|---|---|
| Modelo | `core/crud.js` (`criarModeloCrud`) | consultas parametrizadas, busca, paginação, tratamento de duplicidade e de chave estrangeira |
| Visão | `views/` | EJS com escape automático; textos vêm do dicionário de idiomas |
| Controlador | `core/crud.js` (`criarCrudController`) e `modules/` | valida a entrada, chama o modelo, registra o log e responde |

Cada cadastro novo é descrito por um **descritor** (campos, colunas, validador, permissões) e reaproveita o mesmo modelo, controlador e telas. Foi assim que clientes (vindo do EX3) e produtos foram implementados.

## Módulos

| Módulo | Situação |
|---|---|
| Cadastros: clientes e produtos | completos (CRUD, validação, pesquisa, paginação, log) |
| Cadastros: fornecedores | tela inicial com a lista existente e funcionalidades previstas |
| Vendas/Pedidos | tela inicial (últimos 30 pedidos) |
| Estoque | tela inicial (posição de estoque por produto, com alerta de mínimo) |
| Financeiro: contas a receber e a pagar | telas iniciais |
| Painel | indicadores por perfil, últimos pedidos e estoque baixo |
| Sistema: registro de ações | listagem paginada (somente administrador) |
| Ferramentas: calculadora | a calculadora do EX8, em quadro interno e protegida por login |

## Autenticação e controle de acesso

- Login por e-mail e senha (hash bcrypt). Sessão em cookie `HttpOnly` e `SameSite=Lax`; o identificador de sessão é renovado ao entrar.
- Todas as rotas, exceto login e troca de idioma, exigem usuário autenticado (`exigirLogin`).
- Cada módulo declara quais perfis podem **ver** e **escrever** (`core/permissoes.js`). O menu lateral, o painel e as rotas respeitam a mesma matriz; acesso indevido responde 403.

| Módulo | Administrador | Vendedor | Financeiro |
|---|---|---|---|
| Painel | ver | ver | ver |
| Clientes | ver e escrever | ver e escrever | ver |
| Produtos | ver e escrever | ver | ver |
| Fornecedores | ver | sem acesso | ver |
| Vendas | ver | ver | sem acesso |
| Estoque | ver | ver | sem acesso |
| Contas a receber e a pagar | ver | sem acesso | ver |
| Registro de ações | ver | sem acesso | sem acesso |
| Calculadora | ver | ver | ver |

## Segurança

- Consultas com parâmetros nomeados (sem concatenação de texto).
- Token CSRF em todo formulário que altera dados.
- Política de segurança de conteúdo (CSP) restritiva, `X-Content-Type-Options`, `X-Frame-Options` e `Referrer-Policy`.
- Limite de 10 tentativas de login por minuto por IP; mensagem de erro igual para e-mail inexistente e senha errada.
- Redirecionamentos (idioma e retorno após login) só aceitam caminhos internos.

## Responsividade e internacionalização (EX1 e EX2)

- O layout parte do CSS do EX1: mobile first, com pontos de quebra em 36rem, 62rem e 80rem. Abaixo de 62rem o menu lateral vira uma gaveta aberta pelo botão hambúrguer (`public/js/menu.js`); as tabelas viram listas de cartões em telas pequenas.
- O idioma (português, inglês e espanhol) fica em cookie, vale para todas as páginas e também traduz mensagens de validação, títulos e o atributo `lang`. Datas, números e moeda seguem a região (`Intl`). Para incluir um idioma, crie `locales/<codigo>.json` e registre-o em `locales/index.json`.

## Log de ações

`core/log.js` grava em `logs` o login, o logout, as falhas de login, e toda inclusão, alteração e exclusão feitas pelos cadastros, com usuário, registro afetado e IP.
