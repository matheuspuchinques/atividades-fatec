# EX2 — Internacionalização do Sistema Web

Base: site do EX1 (Balcão Digital), agora em português (Brasil), inglês e espanhol.

## Como executar

```
npm start
```

Abra http://localhost:5173. O navegador precisa de um servidor HTTP porque os textos são carregados com `fetch`; por isso o `server.js` (sem dependências) acompanha o projeto.

## Como funciona

- Os textos ficam em `public/locales/<codigo>.json`. As páginas só têm marcações `data-i18n` (texto), `data-i18n-attr` (atributos como `aria-label` e `content`) e `data-fmt` (datas, moeda e números).
- `public/js/i18n.js` carrega o idioma, aplica as traduções, atualiza o atributo `lang` do `<html>` e os títulos das páginas, e dispara o evento `idioma:mudou`.
- O seletor de idioma fica no cabeçalho. A escolha é salva em `localStorage` e vale para todas as páginas. No primeiro acesso, o idioma do navegador é usado quando existe tradução; caso contrário, português.
- Formatos regionais usam `Intl`: data (26/10/2026 x 10/26/2026), número e moeda (R$ 3.500,00 x $630.00 x 595,00 €), além do plural de "dia/dias".
- As mensagens de validação do formulário e o aviso de envio são traduzidos e mudam na hora se o idioma for trocado com o erro na tela.

Os preços de demonstração usam taxas fixas e ilustrativas (`formato.cambio` em cada JSON). Elas não são cotações reais.

## Como incluir um novo idioma

1. Copie `public/locales/pt-BR.json` para `public/locales/<codigo>.json` e traduza os valores.
2. Ajuste o bloco `formato` (`intl`, `moeda`, `cambio`).
3. Acrescente `{ "codigo": "<codigo>", "nome": "<nome>" }` em `public/locales/index.json`.

Nenhum arquivo de código precisa mudar.

## Prints para a entrega

Capture as mesmas telas nos três idiomas (Início, Serviços e Contato), em 375px e 1280px. Na página de Contato, envie o formulário vazio para mostrar as mensagens de erro traduzidas.
