(() => {
  function el(tag, props = {}, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'texto') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos.flat()) {
      if (f == null || f === false) continue;
      e.append(f.nodeType ? f : document.createTextNode(String(f)));
    }
    return e;
  }

  const abrirDialogo = d => (typeof d.showModal === 'function' ? d.showModal() : d.setAttribute('open', ''));
  const fecharDialogo = d => (typeof d.close === 'function' ? d.close() : d.removeAttribute('open'));

  const moeda = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
  const dataBR = iso => (iso ? iso.split('-').reverse().join('/') : '');

  function aviso(container, tipo, texto, opcoes = {}) {
    const caixa = el('div', { class: 'aviso ' + (tipo === 'ok' ? 'ok' : 'erro-geral'), role: tipo === 'ok' ? 'status' : 'alert' }, el('span', { texto }));
    if (opcoes.acao) caixa.append(el('div', { class: 'acoes-aviso' }, el('button', { type: 'button', class: 'botao pequeno secundario', onclick: opcoes.acao.aoClicar, texto: opcoes.acao.rotulo })));
    container.append(caixa);
    if (opcoes.duracao) setTimeout(() => caixa.remove(), opcoes.duracao);
    return caixa;
  }

  window.UI = { el, abrirDialogo, fecharDialogo, moeda, dataBR, aviso };
})();
