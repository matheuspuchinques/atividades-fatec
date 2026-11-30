# EX8 — Calculadora

Calculadora web em um único arquivo (`index.html`), sem dependências.

## Como executar

Abra `index.html` no navegador. Para publicar, ative o GitHub Pages em Settings > Pages, a partir da branch principal. O GitHub Pages só serve a raiz do repositório ou a pasta `/docs`: se o projeto ficar em uma subpasta, mova o `index.html` para a raiz ou para `/docs`, ou use um repositório só para a calculadora.

## Recursos

- Soma, subtração, multiplicação e divisão, com decimais e negativos
- C, apagar último dígito, porcentagem e troca de sinal
- Precedência de operadores sem `eval()`, com parênteses
- Tratamento de divisão por zero, pontos decimais repetidos, operadores repetidos e precisão de ponto flutuante
- Visor com expressão em andamento, prévia do resultado e histórico das últimas 30 operações
- Teclado físico: dígitos, `+ - * /`, `^`, `%`, `( )`, `Enter`, `Backspace`, `Esc`
- Layout responsivo, tema claro e escuro, modo científico (seno, cosseno, tangente, ln, log, raiz, potência, π, graus e radianos)

## Testes automatizados

Os casos de teste do relatório rodam em um navegador simulado (jsdom):

```
npm install
npm test
```

O comando termina com erro se algum caso falhar.

## Documentação

A lógica de avaliação e os casos de teste (relatório de uma página) estão em `RELATORIO.md`. A suíte completa, com 38 casos, está em `tests/calculadora.test.js`.

## Uso de ferramentas de IA

O código, o relatório e este README foram gerados com o Claude (Anthropic) a partir do enunciado da atividade. Revise, teste e ajuste esta declaração conforme o que você de fato alterou ou escreveu.
