# Atividades Avaliativas — Fatec Americana (2026)

Repositório com os nove exercícios da disciplina, na ordem do enunciado. Os exercícios são progressivos: cada pasta reaproveita o código das anteriores, como o enunciado pede.

| Exercício | Pasta | O que é | Como rodar | Porta |
|---|---|---|---|---|
| EX1 | `ex1-web-responsiva` | site responsivo com 3 páginas e menu hambúrguer | `npm start` | 5173 |
| EX2 | `ex2-i18n-web` | EX1 em português, inglês e espanhol | `npm start` | 5173 |
| EX3 | `ex3-cadastro` | CRUD de clientes em MVC (Express, EJS, SQLite) | `npm install` e `npm start` | 3000 |
| EX4 | `ex4-api` | API REST de clientes com JWT, CORS e OpenAPI | `npm install` e `npm start` | 3000 |
| EX5 | `ex5-mobile-i18n` | app Expo com internacionalização | `npm install` e `npm start` | Expo Go |
| EX6 | `ex6-web-api` | front-end web que consome a API do EX4 | `npm start` (com a API rodando) | 5174 |
| EX7 | `ex7-mobile-app` | app Expo que consome a API do EX4 | `npm install` e `npm start` (com a API rodando) | Expo Go |
| EX8 | `ex8-calculadora` | calculadora web (arquivo único) | abrir `index.html` | |
| EX9 | `ex9-erp` | estrutura de um ERP web | `npm install` e `npm start` | 3010 |

Cada pasta tem um `README.md` com as instruções, a tabela de requisitos do enunciado e a lista do que entregar (prints ou vídeo). Requer Node.js 20 ou superior. O EX3 e o EX4 usam a porta 3000: rode um de cada vez (ou defina `PORT`). O EX6 e o EX7 precisam do EX4 rodando.

## Como os exercícios se reaproveitam

```
EX1 (layout, CSS, menu) ──► EX2 (i18n) ──────────────────────────┐
EX1 ──► EX3 (CRUD, validação) ──► EX4 (API) ──► EX6 (web) ───────┤
                                       └──────► EX5 (i18n mobile) ──► EX7 (mobile)
EX8 (calculadora) ──────────────────────────────────────────────►├──► EX9 (ERP)
```

- O CSS do EX1 é a base visual do EX2, EX3, EX6 e EX9.
- A validação de CPF, CNPJ, CEP e datas (`validacao.js`) nasceu no EX3 e é a mesma no servidor do EX3, na API do EX4, no front-end do EX6, no app do EX7 e no ERP do EX9.
- O modelo e os scripts SQL do EX3 viram a API do EX4. O app do EX5 (i18n) é a base do EX7.
- O ERP do EX9 reaproveita o CRUD do EX3 (generalizado), a internacionalização do EX2 e a responsividade do EX1, e inclui a calculadora do EX8.

Observação sobre o EX5: o enunciado diz que o app do EX7 é a base do EX5. Para seguir a ordem do PDF, a internacionalização foi construída primeiro em um app mínimo, e o EX7 parte dele. O resultado final é o mesmo.

## Verificação

| Onde | O que foi verificado |
|---|---|
| EX3 | 9 testes automatizados (`npm test`): CRUD, validações, duplicidade, pesquisa, paginação, SQL Injection, escape de HTML |
| EX4 | 9 testes automatizados (`npm test`) e a coleção do Postman executada com o newman contra a API real (14 requisições, 19 verificações) |
| EX7 | 12 testes automatizados (`npm test`) do app inteiro: login, token seguro, idioma, lista, paginação, pesquisa, cadastro, edição, exclusão, cache offline, API fora do ar e sessão expirada |
| EX8 | 38 testes automatizados (`npm test`) |
| EX9 | 18 testes automatizados (`npm test`): login, CSRF, perfis, CRUD, integridade, i18n, log, calculadora |
| EX5, EX7, EX9 | `npm run verificar-i18n` confere que os três idiomas têm as mesmas chaves e que o código só usa chaves existentes |
| EX5 e EX7 | o bundle Android compila com o Expo (`npx expo export`) |
| EX1, EX2 e EX6 | verificados durante o desenvolvimento em um navegador simulado (menu, formulários, troca de idioma, formatos regionais, login, CRUD, erros, expiração do token) contra a API real; o repositório não inclui testes automatizados para esses três |

Todo o repositório foi instalado do zero a partir de um clone limpo (`npm ci`) e os testes foram executados.

## O que o repositório não inclui (você precisa providenciar)

- **Prints e vídeos.** Cada exercício pede evidências. Elas não podem ser geradas automaticamente; a seção "Prints para a entrega" de cada README diz o que capturar.
- **Links publicados** (EX1, EX2 e EX8, "se possível") e o **APK** do EX7 (alternativa: instruções para o emulador, já incluídas). Para o GitHub Pages, publique a pasta `public/` do EX1 ou do EX2, ou o `index.html` do EX8 na raiz ou em `/docs` de um repositório.
- **Conferência visual e em dispositivos reais.** A aparência em telas reais e o funcionamento no celular com o Expo Go não puderam ser testados aqui. Abra cada projeto, confira e, se algo estiver diferente, ajuste.
- **O relatório de uma página do EX8** está em `ex8-calculadora/RELATORIO.md`; confira se cabe em uma página no formato que você entregar.

## Git e autoria

O histórico tem um commit por exercício, feito com o autor genérico `Aluno <aluno@exemplo.com>`. Antes de publicar, troque pela sua identidade:

```
git config user.name "Seu Nome"
git config user.email "seu@email.com"
git rebase -r --root --exec "git commit --amend --no-edit --reset-author"
```

## Uso de ferramentas de IA (declaração exigida no enunciado)

Todo o código, os testes, a documentação e os scripts SQL deste repositório foram gerados pelo **Claude (Anthropic)** a partir do enunciado em PDF, incluindo:

| Parte | Uso de IA |
|---|---|
| EX1 a EX9: código-fonte (HTML, CSS, JavaScript, Node.js, React Native) | gerado pela IA |
| Scripts SQL, dados de exemplo, modelagem e DER (EX3, EX4, EX9) | gerados pela IA |
| Testes automatizados, coleção do Postman e OpenAPI (EX3, EX4, EX7, EX8, EX9) | gerados pela IA |
| README de cada exercício, relatório do EX8, documento de arquitetura do EX9 | gerados pela IA |

O enunciado exige que esta declaração reflita o que de fato foi feito. **Revise-a antes de entregar** e ajuste a tabela para indicar o que você escreveu, alterou ou apenas revisou. Também leia e entenda o código: trabalhos idênticos ou copiados recebem nota zero, e você pode ser chamado a explicá-lo.
