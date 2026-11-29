# EX6 — Aplicação Web consumindo a API

Front-end em HTML, CSS e JavaScript puro, separado da API do EX4. O layout reaproveita o CSS responsivo do EX1 e a validação compartilhada do EX3/EX4 (`public/js/validacao.js`, a mesma regra de CPF, CNPJ e CEP usada no servidor).

## Como executar

1. Suba a API do EX4 (em outro terminal):

```
cd ../ex4-api
npm install
npm start
```

2. Suba este front-end:

```
npm start
```

Abra http://localhost:5174 e entre com `admin@fatec.local` e a senha `admin123`.

Para apontar para outra API, altere `API_URL` em `public/js/config.js`. A API do EX4 libera CORS para qualquer origem por padrão; em outro ambiente, defina `CORS_ORIGIN` na API com o endereço do front-end.

## Requisitos do enunciado

| Requisito | Onde |
|---|---|
| Front-end separado da API | pasta própria, servidor estático em `server.js`; só conversa com a API por HTTP |
| Listar, exibir detalhe, incluir, alterar e excluir com `fetch` | `public/js/api.js` (GET lista, GET por id, POST, PUT, DELETE) e `public/js/app.js` |
| Token nas requisições, login e expiração | `Api.login` guarda o token em `sessionStorage` com o horário de validade e o envia em `Authorization: Bearer`. Se o token vence (ou a API responde 401), a tela volta ao login com aviso |
| Indicador de carregamento | indicador "Carregando clientes..." na lista, botões "Entrando...", "Salvando..." e "Excluindo..." |
| Mensagens amigáveis | API fora do ar ou lenta (com botão "Tentar novamente"), cliente que não existe mais (404), erros de validação e duplicidade (400 e 409) mostrados no campo correspondente |
| Atualizar sem recarregar a página | a lista é buscada de novo após cada inclusão, alteração e exclusão |
| Layout responsivo | CSS do EX1: tabela vira lista de cartões em telas pequenas, diálogos adaptáveis |
| Diferencial: API pública externa | ao digitar o CEP, o ViaCEP preenche cidade e UF (`preencherPorCep` em `public/js/app.js`) |

## Segurança no front-end

- Todo texto vindo da API é inserido com `textContent`, nunca como HTML.
- O token fica em `sessionStorage` (apagado ao fechar a aba) e é removido ao sair ou ao expirar.

## Prints para a entrega

Grave um vídeo curto ou capture: login, lista com paginação e pesquisa, formulário com erros, cadastro com sucesso, detalhe, exclusão com confirmação e a mensagem de API fora do ar (pare a API e clique em "Pesquisar").
