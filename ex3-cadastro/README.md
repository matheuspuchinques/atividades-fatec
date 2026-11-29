# EX3 — Módulo de Cadastro (CRUD de clientes)

Cadastro completo de clientes com Node.js, Express, EJS e SQLite, organizado em camadas (MVC). O layout reaproveita o CSS e o menu hambúrguer do EX1.

## Como executar

Requer Node.js 20 ou superior.

```
npm install
npm start
```

Abra http://localhost:3000. Na primeira execução o banco `db/clientes.db` é criado a partir de `db/schema.sql` e preenchido com 28 clientes de exemplo (`db/seed.sql`). Para testes automatizados:

```
npm test
```

## Entidade: Cliente (10 campos)

| Campo | Tipo | Validação |
|---|---|---|
| nome | texto | obrigatório, 3 a 100 caracteres |
| email | e-mail | obrigatório, formato válido, único |
| documento | CPF ou CNPJ | obrigatório, dígitos verificadores válidos, único |
| telefone | telefone | opcional, DDD com 10 ou 11 dígitos |
| cep | CEP | obrigatório, 8 dígitos |
| cidade | texto | opcional, até 80 caracteres |
| uf | seleção (27 estados) | opcional |
| data_nascimento | data | obrigatória, válida e não futura |
| categoria | seleção (regular, premium, vip) | obrigatória |
| limite_credito | número | obrigatório, de 0 a 9.999.999,99 |

## Requisitos do enunciado

| Requisito | Onde |
|---|---|
| Incluir, listar, alterar e excluir | `src/routes/clientes.js` e `src/controllers/clienteController.js` |
| Confirmação antes de excluir | `data-confirmar` nos formulários da lista, tratado em `public/js/pagina.js` |
| Tabela e script SQL com dados de exemplo | `db/schema.sql` e `db/seed.sql` |
| Validação no front-end | `public/js/pagina.js` com máscaras de CPF/CNPJ, telefone e CEP |
| Validação no back-end | `src/validators/validacao.js`, usado pelo servidor e enviado ao navegador (mesma regra nos dois lados) |
| Pesquisa e paginação | pesquisa por nome, e-mail ou CPF/CNPJ; 10 registros por página |
| Camadas (MVC) | `models/` (acesso ao banco), `views/` (EJS), `controllers/`, `routes/` |
| Prepared statements | `src/models/clienteModel.js`: todas as consultas usam parâmetros nomeados |
| Mensagens de sucesso e erro | faixa de aviso após criar, alterar e excluir; mensagens por campo nos formulários |

## Segurança

- Nenhuma consulta concatena texto do usuário; os curingas `%` e `_` da pesquisa são escapados.
- Todo conteúdo exibido passa pelo escape do EJS (`<%= %>`).
- Os avisos usam códigos fixos na URL (`?m=criado`), nunca texto vindo do usuário.

## Prints para a entrega

Capture as telas de cadastro (`/clientes/novo`, vazia e com erros), listagem (`/clientes`, com pesquisa e paginação) e edição (`/clientes/1/editar`).
