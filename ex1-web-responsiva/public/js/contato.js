(() => {
  const form = document.getElementById('form-contato');
  if (!form) return;
  const status = document.getElementById('status');

  const regras = {
    nome: v => (v.trim().length < 3 ? 'Informe seu nome com pelo menos 3 letras.' : ''),
    email: v => (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'Informe um e-mail válido, como nome@dominio.com.' : ''),
    assunto: v => (!v ? 'Escolha um assunto.' : ''),
    mensagem: v => (v.trim().length < 10 ? 'Escreva uma mensagem com pelo menos 10 caracteres.' : '')
  };

  const validar = campo => {
    const el = form.elements[campo];
    const msg = regras[campo](el.value);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    document.getElementById('erro-' + campo).textContent = msg;
    return !msg;
  };

  Object.keys(regras).forEach(campo => {
    form.elements[campo].addEventListener('blur', () => validar(campo));
    form.elements[campo].addEventListener('input', () => {
      if (form.elements[campo].getAttribute('aria-invalid') === 'true') validar(campo);
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const resultados = Object.keys(regras).map(validar);
    status.className = 'aviso';
    if (resultados.every(Boolean)) {
      status.classList.add('ok');
      status.textContent = 'Mensagem validada com sucesso. Esta é uma página de demonstração e nada foi enviado.';
      form.reset();
    } else {
      status.classList.add('erro-geral');
      status.textContent = 'Corrija os campos indicados e tente novamente.';
      const primeiro = Object.keys(regras).find(c => form.elements[c].getAttribute('aria-invalid') === 'true');
      form.elements[primeiro].focus();
    }
  });
})();
