const fs = require('fs');
const path = require('path');

const pasta = path.join(__dirname, '..', '..', 'locales');
const PADRAO = 'pt-BR';

const lista = JSON.parse(fs.readFileSync(path.join(pasta, 'index.json'), 'utf8'));
const dicionarios = Object.fromEntries(lista.map(i => [i.codigo, JSON.parse(fs.readFileSync(path.join(pasta, i.codigo + '.json'), 'utf8'))]));

const caminho = (obj, chave) => chave.split('.').reduce((o, p) => (o == null ? undefined : o[p]), obj);

function lerCookie(req, nome) {
  const bruto = req.headers.cookie || '';
  for (const parte of bruto.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nome) return decodeURIComponent(v.join('='));
  }
  return null;
}

function escolherIdioma(req) {
  const salvo = lerCookie(req, 'idioma');
  if (salvo && dicionarios[salvo]) return salvo;
  for (const item of (req.headers['accept-language'] || '').split(',')) {
    const pref = item.split(';')[0].trim().toLowerCase();
    if (!pref) continue;
    const exato = lista.find(i => i.codigo.toLowerCase() === pref);
    if (exato) return exato.codigo;
    const base = lista.find(i => i.codigo.split('-')[0].toLowerCase() === pref.split('-')[0]);
    if (base) return base.codigo;
  }
  return PADRAO;
}

function criarTradutor(idioma) {
  const dic = dicionarios[idioma];
  return (chave, vars) => {
    let valor = caminho(dic, chave);
    if (typeof valor !== 'string') valor = caminho(dicionarios[PADRAO], chave);
    if (typeof valor !== 'string') return chave;
    return vars ? valor.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m)) : valor;
  };
}

function criarFormatos(idioma) {
  const intl = dicionarios[idioma].formato.intl;
  const moeda = new Intl.NumberFormat(intl, { style: 'currency', currency: 'BRL' });
  const numero = new Intl.NumberFormat(intl);
  const data = new Intl.DateTimeFormat(intl, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
  const dataHora = new Intl.DateTimeFormat(intl, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  return {
    moeda: v => moeda.format(Number(v) || 0),
    numero: v => numero.format(Number(v) || 0),
    data: v => (v ? data.format(new Date(String(v).slice(0, 10) + 'T12:00:00Z')) : ''),
    dataHora: v => (v ? dataHora.format(new Date(String(v).replace(' ', 'T') + 'Z')) : '')
  };
}

function middlewareI18n(req, res, next) {
  const idioma = escolherIdioma(req);
  req.idioma = idioma;
  req.t = criarTradutor(idioma);
  res.locals.idioma = idioma;
  res.locals.idiomas = lista;
  res.locals.t = req.t;
  res.locals.fmt = criarFormatos(idioma);
  next();
}

function trocarIdioma(req, res) {
  const codigo = req.params.codigo;
  if (dicionarios[codigo]) res.cookie('idioma', codigo, { maxAge: 365 * 24 * 3600 * 1000, sameSite: 'lax', httpOnly: true, path: '/' });
  const volta = String(req.query.voltar || '/');
  res.redirect(303, volta.startsWith('/') && !volta.startsWith('//') && !volta.includes('\\') ? volta : '/');
}

module.exports = { middlewareI18n, trocarIdioma, dicionarios, lista, PADRAO };
