(() => {
  const CHAVE = 'idioma';
  const PADRAO = 'pt-BR';
  const cache = {};
  let idiomas = [];
  let atual = PADRAO;

  const buscar = async url => {
    const r = await fetch(url);
    if (!r.ok) throw new Error('Falha ao carregar ' + url);
    return r.json();
  };

  const caminho = (obj, chave) => chave.split('.').reduce((o, p) => (o == null ? undefined : o[p]), obj);

  const dicionario = () => cache[atual] || {};

  const t = (chave, vars) => {
    const valor = caminho(dicionario(), chave);
    if (typeof valor !== 'string') {
      console.warn('Tradução ausente:', chave, atual);
      return chave;
    }
    return vars ? valor.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m)) : valor;
  };

  const lerSalvo = () => {
    try {
      return localStorage.getItem(CHAVE);
    } catch {
      return null;
    }
  };

  const salvar = codigo => {
    try {
      localStorage.setItem(CHAVE, codigo);
    } catch {}
  };

  const codigos = () => idiomas.map(i => i.codigo);

  const escolherInicial = () => {
    const salvo = lerSalvo();
    if (salvo && codigos().includes(salvo)) return salvo;
    for (const pref of navigator.languages || [navigator.language]) {
      const exato = codigos().find(c => c.toLowerCase() === String(pref).toLowerCase());
      if (exato) return exato;
      const base = codigos().find(c => c.split('-')[0] === String(pref).split('-')[0]);
      if (base) return base;
    }
    return PADRAO;
  };

  const formatar = el => {
    const f = dicionario().formato;
    const valor = el.dataset.valor;
    const numero = Number(valor);
    let texto = '';
    switch (el.dataset.fmt) {
      case 'data':
        texto = new Intl.DateTimeFormat(f.intl, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(valor + 'T12:00:00Z'));
        break;
      case 'moeda':
        texto = new Intl.NumberFormat(f.intl, { style: 'currency', currency: f.moeda }).format(numero * f.cambio);
        break;
      case 'numero':
        texto = new Intl.NumberFormat(f.intl).format(numero);
        break;
      case 'dias': {
        const forma = new Intl.PluralRules(f.intl).select(numero) === 'one' ? 'one' : 'other';
        texto = new Intl.NumberFormat(f.intl).format(numero) + ' ' + t('unidades.dias.' + forma);
        break;
      }
    }
    el.textContent = texto;
  };

  const aplicar = () => {
    document.documentElement.lang = atual;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(el => {
      el.dataset.i18nAttr.split(';').forEach(par => {
        const [attr, chave] = par.split(':');
        el.setAttribute(attr.trim(), t(chave.trim()));
      });
    });
    document.querySelectorAll('[data-fmt]').forEach(formatar);
    const seletor = document.getElementById('idioma');
    if (seletor) seletor.value = atual;
    document.dispatchEvent(new CustomEvent('idioma:mudou', { detail: { idioma: atual } }));
  };

  const carregar = async codigo => {
    if (!cache[codigo]) cache[codigo] = await buscar('locales/' + codigo + '.json');
  };

  const definir = async codigo => {
    if (!codigos().includes(codigo)) return;
    await carregar(codigo);
    atual = codigo;
    salvar(codigo);
    aplicar();
  };

  const montarSeletor = () => {
    const seletor = document.getElementById('idioma');
    if (!seletor) return;
    idiomas.forEach(i => {
      const op = document.createElement('option');
      op.value = i.codigo;
      op.textContent = i.nome;
      seletor.appendChild(op);
    });
    seletor.addEventListener('change', () => definir(seletor.value));
  };

  const iniciar = async () => {
    try {
      idiomas = await buscar('locales/index.json');
      montarSeletor();
      atual = escolherInicial();
      await carregar(atual);
      aplicar();
    } catch (erro) {
      console.error(erro);
    } finally {
      document.body.classList.add('pronto');
    }
  };

  window.I18n = { t, definir, idioma: () => atual };
  iniciar();
})();
