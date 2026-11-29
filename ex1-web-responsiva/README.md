# EX1 — Aplicação Web Responsiva

Site institucional fictício (Balcão Digital) com três páginas: Início, Serviços (listagem) e Contato (formulário).

## Como executar

```
npm start
```

Abra http://localhost:5173. O servidor é um arquivo Node sem dependências (`server.js`) que serve a pasta `public/`. Também é possível abrir `public/index.html` direto no navegador ou publicar a pasta `public/` no GitHub Pages ou Netlify.

## Requisitos do enunciado

| Requisito | Onde |
|---|---|
| 3 páginas com menu comum | `public/index.html`, `servicos.html`, `contato.html` |
| HTML5 semântico | `header`, `nav`, `main`, `section`, `article`, `aside`, `footer` |
| Media queries com 3 ou mais breakpoints | `public/css/estilo.css`: 36rem (576px), 62rem (992px) e 80rem (1280px) |
| Flexbox e CSS Grid | cabeçalho, grades de cartões, formulário e página de contato |
| Sem rolagem horizontal | imagens com `max-width: 100%`; a tabela vira lista de cartões abaixo de 36rem |
| Menu hambúrguer nas telas pequenas | `public/js/menu.js` (abre, fecha com Esc e ao tocar em um link) |
| Meta viewport e unidades relativas | `<meta name="viewport">`; `rem`, `%` e `clamp()` no CSS |

## Prints para a entrega

Abra o site no navegador, pressione F12, ative o modo de dispositivo e capture as três larguras: 375px (celular), 768px (tablet) e 1280px (desktop), nas três páginas.
