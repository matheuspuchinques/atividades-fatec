const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const pasta = path.join(raiz, 'locales');
const lista = JSON.parse(fs.readFileSync(path.join(pasta, 'index.json'), 'utf8')).map(i => i.codigo);
const dic = Object.fromEntries(lista.map(l => [l, JSON.parse(fs.readFileSync(path.join(pasta, l + '.json'), 'utf8'))]));

const chaves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? chaves(v, p + k + '.') : [p + k]));
const base = new Set(chaves(dic['pt-BR']));
const espacos = new Set([...base].map(k => k.split('.')[0]));
let problemas = 0;

for (const l of lista) {
  const atuais = new Set(chaves(dic[l]));
  for (const k of base) if (!atuais.has(k)) { console.error(`[${l}] falta ${k}`); problemas++; }
  for (const k of atuais) if (!base.has(k)) { console.error(`[${l}] sobra ${k}`); problemas++; }
}

const arquivos = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? arquivos(path.join(d, e.name)) : /\.(js|ejs)$/.test(e.name) ? [path.join(d, e.name)] : []));
const existe = k => (k.endsWith('.') ? [...base].some(b => b.startsWith(k)) : base.has(k));

for (const arquivo of arquivos(path.join(raiz, 'src'))) {
  const codigo = fs.readFileSync(arquivo, 'utf8');
  for (const m of codigo.matchAll(/'([A-Za-z]+(?:\.[A-Za-z0-9_]+)+\.?)'/g)) {
    const k = m[1];
    if (!espacos.has(k.split('.')[0]) || /\.(html|js|json|ejs|css)$/.test(k)) continue;
    if (!existe(k)) { console.error(`${path.relative(raiz, arquivo)}: chave inexistente ${k}`); problemas++; }
  }
}

console.log(problemas === 0 ? `Traduções consistentes em ${lista.length} idiomas (${base.size} chaves).` : `${problemas} problema(s).`);
process.exit(problemas === 0 ? 0 : 1);
