(() => {
  document.addEventListener('submit', e => {
    const mensagem = e.target.dataset && e.target.dataset.confirmar;
    if (mensagem && !window.confirm(mensagem)) e.preventDefault();
  });

  const form = document.getElementById('form-cliente');
  if (!form || !window.Validacao) return;

  const aplicar = (digitos, padrao) => {
    let saida = '';
    let i = 0;
    for (const ch of padrao) {
      if (i >= digitos.length) break;
      if (ch === '#') saida += digitos[i++];
      else saida += ch;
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

  const mostrar = (el, codigo) => {
    el.setAttribute('aria-invalid', codigo ? 'true' : 'false');
    document.getElementById('erro-' + el.name).textContent = codigo ? Validacao.MENSAGENS[codigo] : '';
  };

  const verificar = (el, resultado) => mostrar(el, resultado.erros[el.name]);

  const resultado = () => Validacao.validarCliente(Object.fromEntries(new FormData(form).entries()));

  campos.forEach(el => {
    const mascara = mascaras[el.dataset.mascara];
    if (mascara) {
      el.value = mascara(el.value);
      el.addEventListener('input', () => {
        el.value = mascara(el.value);
      });
    }
    el.addEventListener('blur', () => verificar(el, resultado()));
    el.addEventListener('input', () => {
      if (el.getAttribute('aria-invalid') === 'true') verificar(el, resultado());
    });
  });

  form.addEventListener('submit', e => {
    const r = resultado();
    campos.forEach(el => verificar(el, r));
    if (!r.valido) {
      e.preventDefault();
      campos.find(el => r.erros[el.name]).focus();
    }
  });
})();
