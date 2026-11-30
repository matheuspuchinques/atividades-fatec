# EX9 — Estrutura de um ERP para plataforma Web

Esqueleto de um ERP em Node.js, Express, EJS e SQLite. Integra os exercícios anteriores: layout responsivo (EX1), internacionalização (EX2), cadastros em camadas (EX3), validações compartilhadas com a API (EX3/EX4) e a calculadora (EX8).

## Como executar

Requer Node.js 20 ou superior.

```
npm install
npm start
```

Abra http://localhost:3010. Na primeira execução o banco `db/erp.db` é criado a partir de `db/schema.sql` e preenchido com `db/seed.sql`.

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@erp.local | admin123 |
| Vendedor | vendas@erp.local | vendas123 |
| Financeiro | financeiro@erp.local | financeiro123 |

Estas senhas servem somente para demonstração. Variáveis de ambiente: `PORT` (3010), `SESSION_SECRET` (defina em produção), `COOKIE_SECURE=true` (com HTTPS), `SESSAO_MINUTOS` (60), `DB_FILE`.

Testes e verificação das traduções:

```
npm test
npm run verificar-i18n
```

## Requisitos do enunciado

| Requisito | Onde |
|---|---|
| Arquitetura (MVC) e estrutura de pastas, núcleo e módulos | `docs/ARQUITETURA.md`; `src/core` (núcleo) e `src/modules` (módulos) |
| DER com Cadastros, Vendas/Pedidos, Estoque e Financeiro | `docs/DER.md` e `db/schema.sql` (10 tabelas e a visão `v_estoque`) |
| Autenticação com controle de acesso por perfil | `src/core/auth.js` e `src/core/permissoes.js`; perfis administrador, vendedor e financeiro |
| Layout padrão: login, menu lateral por módulos, cabeçalho com usuário e painel com indicadores | `src/views/partials/topo.ejs`, `login.ejs`, `dashboard.ejs` |
| Pelo menos 2 cadastros completos (reaproveitando o EX3) | clientes e produtos, em `src/modules/cadastros.js` sobre o CRUD genérico `src/core/crud.js` |
| Demais módulos com navegação e telas iniciais | fornecedores, vendas, estoque, contas a receber e a pagar (`src/modules/iniciais.js`) |
| Responsividade (EX1) e internacionalização (EX2) | `public/css/estilo.css`, `public/js/menu.js`, `locales/` e `src/core/i18n.js` |
| Log de ações importantes | `src/core/log.js`; tela em Sistema > Registro de ações |

## Entregas

- Código-fonte com este README de instalação.
- Diagrama do banco de dados: `docs/DER.md`. Script SQL: `db/schema.sql` e `db/seed.sql`.
- Documento de arquitetura e módulos: `docs/ARQUITETURA.md`.
- Prints ou vídeo: percorra login (com cada perfil), painel, clientes, produtos, as telas de módulos, o registro de ações e a troca de idioma, em tela de celular e de desktop.

## Observação de implantação

A sessão usa o armazenamento em memória do `express-session`, adequado para o trabalho e para testes. Em produção, troque por um armazenamento persistente (por exemplo, Redis ou SQLite) e use HTTPS.
