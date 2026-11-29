# EX4 — API/WebService REST de clientes

API REST em Node.js (Express) para a entidade Cliente do EX3. O modelo (`src/models/clienteModel.js`), a validação (`src/validators/validacao.js`) e os scripts SQL vêm do EX3 e foram reaproveitados. A API é a base dos EX6 (web) e EX7 (mobile).

## Como executar

Requer Node.js 20 ou superior.

```
npm install
npm start
```

A API sobe em http://localhost:3000. Na primeira execução o banco `db/api.db` é criado com 28 clientes de exemplo e um usuário administrador. Para rodar os testes automatizados: `npm test`.

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | 3000 | porta da API |
| `JWT_SECRET` | segredo de desenvolvimento | segredo de assinatura do token (defina em produção) |
| `JWT_EXPIRA_SEGUNDOS` | 3600 | validade do token |
| `CORS_ORIGIN` | `*` | origens permitidas, separadas por vírgula |
| `ADMIN_EMAIL` / `ADMIN_SENHA` | admin@fatec.local / admin123 | usuário criado quando o banco está vazio |
| `DB_FILE` | db/api.db | arquivo do banco SQLite |

## Endpoints

| Verbo | Rota | Sucesso | Erros possíveis |
|---|---|---|---|
| GET | `/saude` | 200 | |
| POST | `/auth/login` | 200 com token | 400, 401, 429 |
| GET | `/clientes?busca=&pagina=&limite=` | 200 | 400, 401 |
| GET | `/clientes/{id}` | 200 | 400, 401, 404 |
| POST | `/clientes` | 201 com cabeçalho `Location` | 400, 401, 409 |
| PUT | `/clientes/{id}` | 200 | 400, 401, 404, 409 |
| PATCH | `/clientes/{id}` | 200 | 400, 401, 404, 409 |
| DELETE | `/clientes/{id}` | 204 sem corpo | 400, 401, 404 |

Erros de servidor inesperados devolvem 500 com mensagem genérica, sem detalhes internos.

### Exemplo: login

```
POST /auth/login
Content-Type: application/json

{ "email": "admin@fatec.local", "senha": "admin123" }
```

```
200 OK
{ "token": "eyJhbGciOi...", "tipo": "Bearer", "expiraEm": 3600, "usuario": { "id": 1, "nome": "Administrador", "email": "admin@fatec.local" } }
```

### Exemplo: criar cliente

```
POST /clientes
Authorization: Bearer <token>
Content-Type: application/json

{ "nome": "Maria da Silva", "email": "maria@exemplo.com", "documento": "529.982.247-25",
  "telefone": "(19) 98765-4321", "cep": "13465-000", "cidade": "Americana", "uf": "SP",
  "data_nascimento": "1990-05-17", "categoria": "premium", "limite_credito": 1500.5 }
```

```
201 Created
Location: /clientes/29
{ "id": 29, "nome": "Maria da Silva", "email": "maria@exemplo.com", "documento": "52998224725", ... }
```

### Exemplo: erro de validação

```
400 Bad Request
{ "erro": { "codigo": "VALIDACAO", "mensagem": "Os dados enviados são inválidos.",
            "detalhes": { "documento": "Informe um CPF ou CNPJ válido.", "cep": "Informe um CEP com 8 dígitos." } } }
```

### Exemplo: listagem

```
GET /clientes?busca=Padaria&pagina=1&limite=10
200 OK
{ "dados": [ { "id": 27, "nome": "Padaria Pão Quente ME", ... } ],
  "paginacao": { "pagina": 1, "limite": 10, "total": 1, "totalPaginas": 1 } }
```

Códigos de erro (`erro.codigo`): `VALIDACAO`, `CORPO_INVALIDO`, `JSON_INVALIDO`, `PARAMETRO_INVALIDO`, `ID_INVALIDO`, `NAO_AUTORIZADO`, `TOKEN_INVALIDO`, `TOKEN_EXPIRADO`, `CREDENCIAIS_INVALIDAS`, `NAO_ENCONTRADO`, `ROTA_NAO_ENCONTRADA`, `CONFLITO`, `TENTATIVAS_EXCESSIVAS`, `ERRO_INTERNO`.

## Requisitos do enunciado

| Requisito | Onde |
|---|---|
| Verbos e rotas REST | `src/routes/clientes.js` |
| JSON e status corretos | `src/controllers/clienteController.js` |
| Validação e erros padronizados | `src/validators/validacao.js` e `src/erros.js` |
| Autenticação | JWT (HS256) com senha criptografada com bcrypt: `src/auth.js` |
| CORS | `src/app.js`, com preflight, `Authorization` e `Location` expostos |
| Documentação | este README, `docs/openapi.yaml` (Swagger/OpenAPI) e `docs/api.postman_collection.json` |

## Documentação e testes de requisição

- **OpenAPI:** abra `docs/openapi.yaml` em https://editor.swagger.io para visualizar e testar.
- **Postman/Insomnia:** importe `docs/api.postman_collection.json` e execute a coleção na ordem. O login guarda o token e a criação guarda o id; cada requisição traz testes de status.
- **Testes automatizados:** `npm test` cobre login, token ausente, inválido, expirado e sem assinatura, ciclo completo do CRUD, validação, duplicidade, paginação, SQL Injection, CORS e limite de tentativas de login.

## Segurança

- Consultas parametrizadas em todo acesso ao banco.
- A senha é guardada somente como hash bcrypt; o login responde igual para e-mail inexistente e senha errada.
- Limite de 10 tentativas de login por minuto por IP.
- O token só é aceito com o algoritmo HS256; tokens sem assinatura são recusados.
