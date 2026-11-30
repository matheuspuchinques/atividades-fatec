# EX8 — Calculadora: lógica e casos de teste

## Como as expressões são avaliadas

A entrada vira um texto (por exemplo `2+3×4`) que só é interpretado ao pressionar `=` ou para mostrar a prévia do resultado. Não há `eval()`.

1. **Preparação:** operadores soltos no fim são descartados (`5+` vira `5`) e parênteses abertos são fechados.
2. **Tokens:** o texto vira números, operadores, parênteses, funções e `π`.
3. **Análise sintática:** um analisador descendente recursivo aplica a precedência, do menor para o maior nível: soma e subtração, multiplicação e divisão, sinal unário, potência (associativa à direita) e porcentagem. Por isso `2+3×4 = 14` e `−2^2 = −4`.
4. **Porcentagem:** `n%` vale `n/100`; como último termo de uma soma ou subtração, vale a porcentagem do valor à esquerda (`200+10% = 220`).
5. **Precisão:** cada operação é arredondada para 12 algarismos significativos, o que corrige o erro de ponto flutuante (`0,1+0,2 = 0,3`).
6. **Erros:** divisão por zero, raiz de negativo, logaritmo inválido, tangente indefinida e resultado fora do limite mostram mensagem no visor.

Na digitação, o segundo ponto decimal é ignorado, operadores repetidos são substituídos (`5+×3` vira `5×3`), `×−` permite número negativo e zeros à esquerda são evitados.

## Casos de teste

Executados em um navegador simulado (jsdom), com cliques nos botões e eventos de teclado. A suíte completa tem 38 casos e roda com `npm test`: **38 de 38 aprovados**. Os principais:

| Entrada | Esperado | Obtido | Situação |
|---|---|---|---|
| 2 + 3 × 4 | 14 | 14 | Aprovado |
| 0,1 + 0,2 | 0,3 | 0,3 | Aprovado |
| 10 ÷ 0 | Divisão por zero | Divisão por zero | Aprovado |
| 1 , 2 , 3 (dois pontos) | 1,23 | 1,23 | Aprovado |
| 5 + × 3 | 15 | 15 | Aprovado |
| 5 × − 3 | −15 | −15 | Aprovado |
| 200 + 10 % | 220 | 220 | Aprovado |
| − 2 ^ 2 | −4 | −4 | Aprovado |
| 2 ^ 3 ^ 2 | 512 | 512 | Aprovado |
| (2 + 3 (parêntese aberto) | 5 | 5 | Aprovado |
| sin(30) em DEG | 0,5 | 0,5 | Aprovado |
| tan(90) em DEG | Tangente indefinida | Tangente indefinida | Aprovado |
| √(−4) | Raiz de número negativo | Raiz de número negativo | Aprovado |
| Teclado: 2 * 3 Enter | 6 | 6 | Aprovado |
