const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function boot() {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {} });
      w.CSS = { escape: s => s };
    }
  });
  return dom.window;
}

const MAP = {
  '÷': ['op', '÷'], '×': ['op', '×'], '−': ['op', '−'], '+': ['op', '+'],
  ',': ['dot'], '=': ['eq'], C: ['clear'], '⌫': ['back'], '%': ['pct'], '±': ['sign'],
  sin: ['fn', 'sin'], cos: ['fn', 'cos'], tan: ['fn', 'tan'], ln: ['fn', 'ln'], log: ['fn', 'log'], '√': ['fn', '√'],
  'x²': ['pow', '2'], 'xʸ': ['pow', 'y'], 'π': ['pi'], '(': ['lp'], ')': ['rp'], mode: ['mode']
};

function run(tokens, opts = {}) {
  const w = boot();
  const d = w.document;
  const sel = ([a, v]) => d.querySelector('button[data-a="' + a + '"]' + (v !== undefined ? '[data-v="' + v + '"]' : ''));
  for (const t of tokens) {
    if (opts.keys) {
      w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: t, bubbles: true, cancelable: true }));
      continue;
    }
    const spec = /^\d$/.test(t) ? ['digit', t] : MAP[t];
    if (!spec) throw new Error('token desconhecido ' + t);
    const b = sel(spec);
    if (!b) throw new Error('botão não encontrado ' + t);
    b.click();
  }
  return {
    main: d.getElementById('main').textContent,
    expr: d.getElementById('expr').textContent.replace(/\u00a0/g, ''),
    err: d.getElementById('main').classList.contains('err')
  };
}

const norm = s => s.replace(/\u2212/g, '-');

const cases = [
  ['2 + 3 × 4', ['2', '+', '3', '×', '4', '='], '14'],
  ['0,1 + 0,2', ['0', ',', '1', '+', '0', ',', '2', '='], '0,3'],
  ['0,1 × 3', ['0', ',', '1', '×', '3', '='], '0,3'],
  ['10 ÷ 0', ['1', '0', '÷', '0', '='], 'Divisão por zero'],
  ['1 , 2 , 3 (dois pontos)', ['1', ',', '2', ',', '3'], '1,23'],
  ['5 + × 3', ['5', '+', '×', '3', '='], '15'],
  ['5 × − 3', ['5', '×', '−', '3', '='], '-15'],
  ['200 + 10 %', ['2', '0', '0', '+', '1', '0', '%', '='], '220'],
  ['200 − 10 %', ['2', '0', '0', '−', '1', '0', '%', '='], '180'],
  ['50 %', ['5', '0', '%', '='], '0,5'],
  ['7 +/− (uma vez)', ['7', '±'], '-7'],
  ['7 +/− (duas vezes)', ['7', '±', '±'], '7'],
  ['123 ⌫', ['1', '2', '3', '⌫'], '12'],
  ['1 ÷ 3', ['1', '÷', '3', '='], '0,333333333333'],
  ['− 2 ^ 2', ['−', '2', 'xʸ', '2', '='], '-4'],
  ['2 ^ 3 ^ 2', ['2', 'xʸ', '3', 'xʸ', '2', '='], '512'],
  ['(2 + 3) × 4', ['(', '2', '+', '3', ')', '×', '4', '='], '20'],
  ['(2 + 3 (parêntese aberto)', ['(', '2', '+', '3', '='], '5'],
  ['sin(30) em DEG', ['sin', '3', '0', '='], '0,5'],
  ['cos(90) em DEG', ['cos', '9', '0', '='], '0'],
  ['tan(90) em DEG', ['tan', '9', '0', '='], 'Tangente indefinida'],
  ['√(−4)', ['√', '−', '4', '='], 'Raiz de número negativo'],
  ['√(144)', ['√', '1', '4', '4', '='], '12'],
  ['ln(0)', ['ln', '0', '='], 'Logaritmo inválido'],
  ['log(1000)', ['log', '1', '0', '0', '0', '='], '3'],
  ['Digitar 9 depois de um resultado', ['2', '+', '3', '=', '9'], '9'],
  ['Operador depois de um resultado', ['2', '+', '3', '=', '+', '1', '='], '6'],
  ['sin(90) em RAD', ['mode', 'sin', '9', '0', '='], '0,893996663601'],
  ['0 ÷ 0', ['0', '÷', '0', '='], 'Divisão por zero'],
  ['0 0 5 (zeros à esquerda)', ['0', '0', '5'], '5'],
  ['sin( ⌫ (apaga a função inteira)', ['sin', '⌫'], '0'],
  ['π × 2', ['π', '×', '2', '='], '6,28318530718'],
  ['2 x² (quadrado)', ['1', '2', 'x²', '='], '144'],
  ['+/− após resultado', ['5', '+', '3', '=', '±'], '-8'],
  ['Teclado: 2 * 3 Enter', ['2', '*', '3', 'Enter'], '6', { keys: true }],
  ['Teclado: 9 Escape', ['9', 'Escape'], '0', { keys: true }],
  ['Teclado: 8 / 4 Enter', ['8', '/', '4', 'Enter'], '2', { keys: true }],
  ['Teclado: 7 Backspace', ['7', '8', 'Backspace'], '7', { keys: true }]
];

let ok = 0;
const rows = [];
for (const [name, toks, exp, opts] of cases) {
  let r;
  try {
    r = run(toks, opts || {});
  } catch (e) {
    r = { main: 'EXCEÇÃO: ' + e.message, expr: '', err: true };
  }
  const pass = norm(r.main) === norm(exp);
  if (pass) ok++;
  rows.push({ name, exp, got: r.main, expr: r.expr, pass });
}
for (const r of rows) console.log((r.pass ? 'OK   ' : 'FALHA') + ' | ' + r.name + ' | esperado=' + r.exp + ' | obtido=' + r.got + ' | expr=' + r.expr);
console.log('\n' + ok + '/' + rows.length + ' passaram');
process.exit(ok === rows.length ? 0 : 1);
