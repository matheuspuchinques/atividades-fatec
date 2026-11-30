const fs = require('fs');
const path = require('path');

const pasta = path.join(__dirname, '..', 'src', 'i18n', 'locales');
const idiomas = fs.readdirSync(pasta).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''));
const dicionarios = Object.fromEntries(idiomas.map(l => [l, JSON.parse(fs.readFileSync(path.join(pasta, l + '.json'), 'utf8'))]));

function chaves(obj, prefixo = '') {
  return Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' ? chaves(v, prefixo + k + '.') : [prefixo + k]));
}

const base = new Set(chaves(dicionarios.pt));
let erros = 0;

for (const l of idiomas) {
  const atuais = new Set(chaves(dicionarios[l]));
  for (const k of base) if (!atuais.has(k)) { console.error(`[${l}] falta a chave ${k}`); erros++; }
  for (const k of atuais) if (!base.has(k)) { console.error(`[${l}] chave sobrando ${k}`); erros++; }
}

function arquivos(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? arquivos(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []));
}

const existe = k => (k.endsWith('.') ? [...base].some(b => b.startsWith(k)) : base.has(k) || base.has(k + '_one') || base.has(k + '_other'));
for (const arquivo of [...arquivos(path.join(__dirname, '..', 'src')), path.join(__dirname, '..', 'App.js')]) {
  const codigo = fs.readFileSync(arquivo, 'utf8');
  for (const m of codigo.matchAll(/\bt\(\s*'([^']+)'/g)) {
    if (!existe(m[1])) { console.error(`${path.relative(process.cwd(), arquivo)}: chave inexistente ${m[1]}`); erros++; }
  }
}

console.log(erros === 0 ? `Traduções consistentes em ${idiomas.length} idiomas (${base.size} chaves).` : `${erros} problema(s) encontrado(s).`);
process.exit(erros === 0 ? 0 : 1);
