(() => {
  document.addEventListener('submit', e => {
    const mensagem = e.target.dataset && e.target.dataset.confirmar;
    if (mensagem && !window.confirm(mensagem)) e.preventDefault();
  });

  const form = document.getElementById('form-registro');
  if (!form) return;

  const validadores = {
    cliente: window.Validacao && window.Validacao.validarCliente,
    produto: window.ValidacaoProduto && window.ValidacaoProduto.validarProduto
  };
  const validar = validadores[form.dataset.validador];
  if (!validar) return;

  let mensagens = {};
  try {
    mensagens = JSON.parse(document.getElementById('erros-i18n').textContent);
  } catch {}

  const aplicar = (digitos, padrao) => {
    let saida = '';
    let i = 0;
    for (const ch of padrao) {
      if (i >= digitos.length) break;
      saida += ch === '#' ? digitos[i++] : ch;
    }
    return saida;
  };

  const mascaras = {
    documento: v => {
      const d = v.replace(/\D/g, '').slice(0, 14);
      return aplicar(d, d.length <= 11 ? '###.###.###-##' : '##.###.###/####-##');
    },
    telefone: v => {
      const d = v.replace(/\D/g, '').slice(0, 11);
      return aplicar(d, d.length <= 10 ? '(##) ####-####' : '(##) #####-####');
    },
    cep: v => aplicar(v.replace(/\D/g, '').slice(0, 8), '#####-###')
  };

  const campos = [...form.querySelectorAll('[data-campo]')];
  const resultado = () => validar(Object.fromEntries(new FormData(form).entries()));

  const mostrar = (el, codigo) => {
    el.setAttribute('aria-invalid', codigo ? 'true' : 'false');
    document.getElementById('erro-' + el.name).textContent = codigo ? mensagens[codigo] || codigo : '';
  };

  campos.forEach(el => {
    const mascara = mascaras[el.dataset.mascara];
    if (mascara) {
      el.value = mascara(el.value);
      el.addEventListener('input', () => {
        el.value = mascara(el.value);
      });
    }
    el.addEventListener('blur', () => mostrar(el, resultado().erros[el.name]));
    el.addEventListener('input', () => {
      if (el.getAttribute('aria-invalid') === 'true') mostrar(el, resultado().erros[el.name]);
    });
  });

  form.addEventListener('submit', e => {
    const r = resultado();
    campos.forEach(el => mostrar(el, r.erros[el.name]));
    if (!r.valido) {
      e.preventDefault();
      campos.find(el => r.erros[el.name]).focus();
    }
  });
})();
