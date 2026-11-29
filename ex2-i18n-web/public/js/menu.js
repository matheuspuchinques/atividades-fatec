(() => {
  const botao = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  if (!botao || !menu) return;

  const rotular = () => {
    const aberto = menu.classList.contains('aberto');
    botao.setAttribute('aria-expanded', String(aberto));
    botao.setAttribute('aria-label', I18n.t(aberto ? 'nav.fechar' : 'nav.abrir'));
  };

  const definir = aberto => {
    menu.classList.toggle('aberto', aberto);
    rotular();
  };

  botao.addEventListener('click', () => definir(!menu.classList.contains('aberto')));

  menu.addEventListener('click', e => {
    if (e.target.closest('a')) definir(false);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('aberto')) {
      definir(false);
      botao.focus();
    }
  });

  document.addEventListener('idioma:mudou', rotular);

  matchMedia('(min-width: 62rem)').addEventListener('change', e => {
    if (e.matches) definir(false);
  });
})();
