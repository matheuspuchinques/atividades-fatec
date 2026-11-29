(() => {
  const form = document.getElementById('form-contato');
  if (!form) return;
  const status = document.getElementById('status');
  const estado = { erros: {}, status: null };

  const regras = {
    nome: v => (v.trim().length < 3 ? 'nome' : ''),
    email: v => (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'email' : ''),
    assunto: v => (!v ? 'assunto' : ''),
    mensagem: v => (v.trim().length < 10 ? 'mensagem' : '')
  };

  const campos = Object.keys(regras);

  const desenhar = () => {
    campos.forEach(campo => {
      const codigo = estado.erros[campo];
      form.elements[campo].setAttribute('aria-invalid', codigo ? 'true' : 'false');
      document.getElementById('erro-' + campo).textContent = codigo ? I18n.t('validacao.' + codigo) : '';
    });
    status.className = 'aviso';
    if (estado.status) {
      status.classList.add(estado.status === 'ok' ? 'ok' : 'erro-geral');
      status.textContent = I18n.t('contato.status.' + estado.status);
    } else {
      status.textContent = '';
    }
  };

  const validar = campo => {
    estado.erros[campo] = regras[campo](form.elements[campo].value);
    return !estado.erros[campo];
  };

  campos.forEach(campo => {
    form.elements[campo].addEventListener('blur', () => {
      validar(campo);
      desenhar();
    });
    form.elements[campo].addEventListener('input', () => {
      if (estado.erros[campo]) {
        validar(campo);
        desenhar();
      }
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const todos = campos.map(validar).every(Boolean);
    estado.status = todos ? 'ok' : 'erro';
    desenhar();
    if (todos) {
      form.reset();
      estado.erros = {};
      estado.status = 'ok';
    } else {
      form.elements[campos.find(c => estado.erros[c])].focus();
    }
  });

  document.addEventListener('idioma:mudou', desenhar);
})();
