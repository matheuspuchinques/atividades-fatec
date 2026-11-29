(() => {
  const { Api, UI, Validacao } = window;
  const { el, abrirDialogo, fecharDialogo } = UI;
  const $ = id => document.getElementById(id);

  const estado = { pagina: 1, busca: '', limite: 10, editandoId: null, excluindo: null, pedido: 0, temporizadorSessao: null };

  const ROTULOS_CATEGORIA = { regular: 'Regular', premium: 'Premium', vip: 'VIP' };

  const CAMPOS = [
    { nome: 'nome', rotulo: 'Nome completo', tipo: 'text', obrigatorio: true, atributos: { maxlength: 100, autocomplete: 'off' } },
    { nome: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true, atributos: { maxlength: 120, autocomplete: 'off' } },
    { nome: 'documento', rotulo: 'CPF ou CNPJ', tipo: 'text', obrigatorio: true, atributos: { maxlength: 18, inputmode: 'numeric' }, mascara: 'documento' },
    { nome: 'telefone', rotulo: 'Telefone', tipo: 'tel', obrigatorio: false, atributos: { maxlength: 15 }, dica: 'Opcional. Com DDD.', mascara: 'telefone' },
    { nome: 'cep', rotulo: 'CEP', tipo: 'text', obrigatorio: true, atributos: { maxlength: 9, inputmode: 'numeric' }, mascara: 'cep', viaCep: true },
    { nome: 'cidade', rotulo: 'Cidade', tipo: 'text', obrigatorio: false, atributos: { maxlength: 80 } },
    { nome: 'uf', rotulo: 'UF', tipo: 'select', obrigatorio: false, opcoes: Validacao.UFS.map(u => [u, u]), vazio: 'Selecione' },
    { nome: 'data_nascimento', rotulo: 'Data de nascimento ou fundação', tipo: 'date', obrigatorio: true, atributos: { min: '1900-01-01' } },
    { nome: 'categoria', rotulo: 'Categoria', tipo: 'select', obrigatorio: true, opcoes: Validacao.CATEGORIAS.map(c => [c, ROTULOS_CATEGORIA[c]]) },
    { nome: 'limite_credito', rotulo: 'Limite de crédito (R$)', tipo: 'number', obrigatorio: true, atributos: { min: 0, max: 9999999.99, step: 0.01, inputmode: 'decimal' } }
  ];

  const aplicarMascara = (digitos, padrao) => {
    let saida = '';
    let i = 0;
    for (const ch of padrao) {
      if (i >= digitos.length) break;
      saida += ch === '#' ? digitos[i++] : ch;
    }
    return saida;
  };

  const MASCARAS = {
    documento: v => {
      const d = v.replace(/\D/g, '').slice(0, 14);
      return aplicarMascara(d, d.length <= 11 ? '###.###.###-##' : '##.###.###/####-##');
    },
    telefone: v => {
      const d = v.replace(/\D/g, '').slice(0, 11);
      return aplicarMascara(d, d.length <= 10 ? '(##) ####-####' : '(##) #####-####');
    },
    cep: v => aplicarMascara(v.replace(/\D/g, '').slice(0, 8), '#####-###')
  };

  const campo = nome => $('campo-' + nome);
  const mensagemDe = codigo => Validacao.MENSAGENS[codigo] || codigo;

  function mostrarAviso(tipo, texto, opcoes) {
    return UI.aviso($('avisos'), tipo, texto, { duracao: tipo === 'ok' ? 5000 : 0, ...opcoes });
  }

  function limparAvisos() {
    $('avisos').replaceChildren();
  }

  function mostrarTela(nome) {
    $('tela-login').hidden = nome !== 'login';
    $('tela-clientes').hidden = nome !== 'clientes';
    $('usuario').hidden = nome !== 'clientes';
  }

  function fecharTodosDialogos() {
    ['dlg-detalhe', 'dlg-form', 'dlg-excluir'].forEach(id => fecharDialogo($(id)));
  }

  function mostrarLogin(mensagem) {
    clearTimeout(estado.temporizadorSessao);
    fecharTodosDialogos();
    limparAvisos();
    mostrarTela('login');
    if (mensagem) mostrarAviso('erro', mensagem);
    $('login-email').focus();
  }

  function agendarExpiracao(sessao) {
    clearTimeout(estado.temporizadorSessao);
    const restante = Math.min(sessao.expiraEm - Date.now(), 2147483000);
    estado.temporizadorSessao = setTimeout(() => {
      if (!Api.lerSessao()) mostrarLogin('Sua sessão expirou. Faça login novamente.');
    }, Math.max(restante, 0) + 50);
  }

  function entrarNoSistema(sessao) {
    $('nome-usuario').textContent = sessao.usuario.nome;
    limparAvisos();
    mostrarTela('clientes');
    agendarExpiracao(sessao);
    carregar();
  }

  function marcarErroLogin(chave, texto) {
    $('erro-login-' + chave).textContent = texto || '';
    $(`login-${chave}`).setAttribute('aria-invalid', texto ? 'true' : 'false');
  }

  async function aoEnviarLogin(e) {
    e.preventDefault();
    const email = $('login-email').value.trim();
    const senha = $('login-senha').value;
    marcarErroLogin('email', email ? '' : 'Informe o e-mail.');
    marcarErroLogin('senha', senha ? '' : 'Informe a senha.');
    $('erro-login').textContent = '';
    if (!email || !senha) return;
    const botao = $('btn-entrar');
    botao.disabled = true;
    botao.textContent = 'Entrando...';
    try {
      const sessao = await Api.login(email, senha);
      $('form-login').reset();
      entrarNoSistema(sessao);
    } catch (erro) {
      $('erro-login').textContent = erro.status === 401 ? 'E-mail ou senha incorretos.' : erro.message;
    } finally {
      botao.disabled = false;
      botao.textContent = 'Entrar';
    }
  }

  function definirCarregando(ativo) {
    $('carregando').hidden = !ativo;
    $('lista').setAttribute('aria-busy', String(ativo));
  }

  function linhaDoCliente(c) {
    const cidade = c.cidade ? c.cidade + (c.uf ? ' / ' + c.uf : '') : '-';
    return el(
      'tr',
      {},
      el('td', { 'data-rotulo': 'Nome', texto: c.nome }),
      el('td', { 'data-rotulo': 'Documento', texto: Validacao.formatarDocumento(c.documento) }),
      el('td', { 'data-rotulo': 'Cidade', texto: cidade }),
      el('td', { 'data-rotulo': 'Categoria' }, el('span', { class: 'selo ' + c.categoria, texto: ROTULOS_CATEGORIA[c.categoria] || c.categoria })),
      el('td', { class: 'num', 'data-rotulo': 'Limite', texto: UI.moeda(c.limite_credito) }),
      el(
        'td',
        { class: 'num', 'data-rotulo': 'Ações' },
        el(
          'div',
          { class: 'acoes-celula' },
          el('button', { type: 'button', class: 'botao secundario pequeno', 'aria-label': 'Ver detalhes de ' + c.nome, onclick: () => abrirDetalhe(c.id), texto: 'Detalhes' }),
          el('button', { type: 'button', class: 'botao secundario pequeno', 'aria-label': 'Editar ' + c.nome, onclick: () => abrirFormulario(c.id), texto: 'Editar' }),
          el('button', { type: 'button', class: 'botao perigo pequeno', 'aria-label': 'Excluir ' + c.nome, onclick: () => abrirExclusao(c), texto: 'Excluir' })
        )
      )
    );
  }

  function desenharPaginas(p) {
    const lista = $('paginacao');
    lista.replaceChildren();
    $('nav-paginas').hidden = p.totalPaginas <= 1;
    if (p.totalPaginas <= 1) return;
    const inicio = Math.max(1, Math.min(p.pagina - 2, p.totalPaginas - 4));
    const fim = Math.min(p.totalPaginas, inicio + 4);
    const botao = (texto, destino, extra = {}) => el('li', {}, el('button', { type: 'button', onclick: () => irParaPagina(destino), texto, ...extra }));
    lista.append(botao('Anterior', p.pagina - 1, { disabled: p.pagina <= 1 }));
    for (let n = inicio; n <= fim; n++) lista.append(botao(String(n), n, { 'aria-label': 'Página ' + n, ...(n === p.pagina ? { 'aria-current': 'page' } : {}) }));
    lista.append(botao('Próxima', p.pagina + 1, { disabled: p.pagina >= p.totalPaginas }));
  }

  async function carregar() {
    const pedido = ++estado.pedido;
    $('erro-lista').replaceChildren();
    definirCarregando(true);
    try {
      const resposta = await Api.clientes.listar({ pagina: estado.pagina, limite: estado.limite, ...(estado.busca ? { busca: estado.busca } : {}) });
      if (pedido !== estado.pedido) return;
      const { dados, paginacao } = resposta;
      if (dados.length === 0 && paginacao.total > 0 && estado.pagina > 1) {
        estado.pagina = paginacao.totalPaginas;
        return carregar();
      }
      estado.pagina = paginacao.pagina;
      $('corpo-tabela').replaceChildren(...dados.map(linhaDoCliente));
      $('tabela').hidden = dados.length === 0;
      $('vazio').hidden = dados.length !== 0;
      $('resumo').textContent = paginacao.total + (paginacao.total === 1 ? ' cliente encontrado' : ' clientes encontrados') + (estado.busca ? ' para "' + estado.busca + '"' : '');
      $('btn-limpar').hidden = !estado.busca;
      desenharPaginas(paginacao);
    } catch (erro) {
      if (pedido !== estado.pedido || erro.codigo === 'SESSAO_EXPIRADA') return;
      $('tabela').hidden = true;
      $('vazio').hidden = true;
      $('nav-paginas').hidden = true;
      $('resumo').textContent = '';
      UI.aviso($('erro-lista'), 'erro', erro.message, { acao: { rotulo: 'Tentar novamente', aoClicar: carregar } });
    } finally {
      if (pedido === estado.pedido) definirCarregando(false);
    }
  }

  function irParaPagina(n) {
    estado.pagina = n;
    carregar();
  }

  async function abrirDetalhe(id) {
    limparAvisos();
    try {
      const c = await Api.clientes.obter(id);
      const itens = [
        ['Nome', c.nome], ['E-mail', c.email], ['Documento', Validacao.formatarDocumento(c.documento)], ['Telefone', c.telefone ? Validacao.formatarTelefone(c.telefone) : '-'],
        ['CEP', Validacao.formatarCep(c.cep)], ['Cidade', c.cidade ? c.cidade + (c.uf ? ' / ' + c.uf : '') : '-'], ['Data de nascimento ou fundação', UI.dataBR(c.data_nascimento)],
        ['Categoria', ROTULOS_CATEGORIA[c.categoria] || c.categoria], ['Limite de crédito', UI.moeda(c.limite_credito)], ['Cadastrado em', c.criado_em]
      ];
      $('detalhes').replaceChildren(...itens.map(([rotulo, valor]) => el('div', {}, el('dt', { texto: rotulo }), el('dd', { texto: valor }))));
      abrirDialogo($('dlg-detalhe'));
    } catch (erro) {
      tratarErroOperacao(erro);
    }
  }

  function tratarErroOperacao(erro) {
    if (erro.codigo === 'SESSAO_EXPIRADA' || erro.status === 401) return;
    if (erro.status === 404) {
      mostrarAviso('erro', 'Este cliente não existe mais. A lista foi atualizada.');
      carregar();
      return;
    }
    mostrarAviso('erro', erro.message);
  }

  function construirFormulario() {
    const area = $('campos-form');
    CAMPOS.forEach(c => {
      const id = 'campo-' + c.nome;
      let controle;
      if (c.tipo === 'select') {
        controle = el('select', { id, name: c.nome, 'aria-describedby': 'erro-' + c.nome }, c.vazio ? el('option', { value: '', texto: c.vazio }) : null, c.opcoes.map(([valor, rotulo]) => el('option', { value: valor, texto: rotulo })));
      } else {
        controle = el('input', { id, name: c.nome, type: c.tipo, 'aria-describedby': 'erro-' + c.nome, ...(c.atributos || {}) });
      }
      if (c.obrigatorio) controle.setAttribute('required', '');
      const mascara = MASCARAS[c.mascara];
      if (mascara) controle.addEventListener('input', () => (controle.value = mascara(controle.value)));
      controle.addEventListener('blur', () => validarCampo(c.nome));
      controle.addEventListener('input', () => {
        if (controle.getAttribute('aria-invalid') === 'true') validarCampo(c.nome);
      });
      if (c.viaCep) controle.addEventListener('input', preencherPorCep);
      area.append(
        el(
          'div',
          { class: 'campo' },
          el('label', { for: id }, c.rotulo, c.obrigatorio ? el('span', { class: 'obrigatorio', 'aria-hidden': 'true', texto: ' *' }) : null),
          controle,
          c.dica ? el('p', { class: 'dica', texto: c.dica }) : null,
          c.viaCep ? el('p', { class: 'dica', id: 'dica-cep', 'aria-live': 'polite' }) : null,
          el('p', { class: 'erro', id: 'erro-' + c.nome, 'aria-live': 'polite' })
        )
      );
    });
  }

  function marcarCampo(nome, texto) {
    const controle = campo(nome);
    const area = $('erro-' + nome);
    if (!controle || !area) return false;
    controle.setAttribute('aria-invalid', texto ? 'true' : 'false');
    area.textContent = texto || '';
    return true;
  }

  const coletar = () => Object.fromEntries(CAMPOS.map(c => [c.nome, campo(c.nome).value]));

  function validarCampo(nome) {
    const r = Validacao.validarCliente(coletar());
    marcarCampo(nome, r.erros[nome] ? mensagemDe(r.erros[nome]) : '');
  }

  let ultimoCep = '';
  async function preencherPorCep() {
    const cep = campo('cep').value.replace(/\D/g, '');
    const dica = $('dica-cep');
    if (cep.length !== 8) {
      ultimoCep = '';
      dica.textContent = '';
      return;
    }
    if (cep === ultimoCep) return;
    ultimoCep = cep;
    dica.textContent = 'Buscando endereço...';
    try {
      const resposta = await fetch('https://viacep.com.br/ws/' + cep + '/json/');
      const dados = await resposta.json();
      if (cep !== ultimoCep) return;
      if (dados.erro) {
        dica.textContent = 'CEP não encontrado no ViaCEP. Preencha a cidade manualmente.';
        return;
      }
      campo('cidade').value = dados.localidade || '';
      campo('uf').value = dados.uf || '';
      dica.textContent = [dados.logradouro, dados.bairro].filter(Boolean).join(', ');
    } catch {
      if (cep === ultimoCep) dica.textContent = 'Não foi possível consultar o ViaCEP agora. Preencha a cidade manualmente.';
    }
  }

  function limparErrosFormulario() {
    $('erro-form').textContent = '';
    CAMPOS.forEach(c => marcarCampo(c.nome, ''));
    $('dica-cep').textContent = '';
    ultimoCep = '';
  }

  function preencherFormulario(c) {
    CAMPOS.forEach(def => {
      let v = c ? c[def.nome] : def.nome === 'categoria' ? 'regular' : '';
      if (v == null) v = '';
      if (def.nome === 'documento') v = Validacao.formatarDocumento(v);
      if (def.nome === 'cep') v = Validacao.formatarCep(v);
      if (def.nome === 'telefone') v = Validacao.formatarTelefone(v);
      campo(def.nome).value = v;
    });
  }

  async function abrirFormulario(id) {
    limparAvisos();
    estado.editandoId = id || null;
    let cliente = null;
    if (id) {
      try {
        cliente = await Api.clientes.obter(id);
      } catch (erro) {
        return tratarErroOperacao(erro);
      }
    }
    limparErrosFormulario();
    preencherFormulario(cliente);
    $('t-form').textContent = id ? 'Editar cliente' : 'Novo cliente';
    abrirDialogo($('dlg-form'));
    campo('nome').focus();
  }

  function definirSalvando(ativo) {
    const botao = $('btn-salvar');
    botao.disabled = ativo;
    botao.textContent = ativo ? 'Salvando...' : 'Salvar';
    $('form-cliente').setAttribute('aria-busy', String(ativo));
  }

  async function aoEnviarFormulario(e) {
    e.preventDefault();
    limparErrosFormulario();
    const r = Validacao.validarCliente(coletar());
    if (!r.valido) {
      Object.entries(r.erros).forEach(([nome, codigo]) => marcarCampo(nome, mensagemDe(codigo)));
      campo(Object.keys(r.erros)[0]).focus();
      return;
    }
    definirSalvando(true);
    try {
      if (estado.editandoId) await Api.clientes.atualizar(estado.editandoId, r.valores);
      else await Api.clientes.criar(r.valores);
      const edicao = Boolean(estado.editandoId);
      fecharDialogo($('dlg-form'));
      mostrarAviso('ok', edicao ? 'Cliente atualizado com sucesso.' : 'Cliente cadastrado com sucesso.');
      await carregar();
    } catch (erro) {
      if (erro.codigo === 'SESSAO_EXPIRADA' || erro.status === 401) return;
      if (erro.detalhes && typeof erro.detalhes === 'object') {
        const semCampo = [];
        Object.entries(erro.detalhes).forEach(([nome, texto]) => {
          if (!marcarCampo(nome, texto)) semCampo.push(texto);
        });
        const primeiro = Object.keys(erro.detalhes).find(n => campo(n));
        if (primeiro) campo(primeiro).focus();
        if (semCampo.length) $('erro-form').textContent = semCampo.join(' ');
      } else if (erro.status === 404) {
        fecharDialogo($('dlg-form'));
        tratarErroOperacao(erro);
      } else {
        $('erro-form').textContent = erro.message;
      }
    } finally {
      definirSalvando(false);
    }
  }

  function abrirExclusao(cliente) {
    limparAvisos();
    estado.excluindo = cliente;
    $('texto-excluir').textContent = 'Excluir o cliente ' + cliente.nome + '? Esta ação não pode ser desfeita.';
    $('erro-excluir').textContent = '';
    abrirDialogo($('dlg-excluir'));
  }

  async function confirmarExclusao() {
    const botao = $('btn-confirmar-excluir');
    botao.disabled = true;
    botao.textContent = 'Excluindo...';
    try {
      await Api.clientes.excluir(estado.excluindo.id);
      fecharDialogo($('dlg-excluir'));
      mostrarAviso('ok', 'Cliente excluído com sucesso.');
      await carregar();
    } catch (erro) {
      if (erro.codigo === 'SESSAO_EXPIRADA' || erro.status === 401) return;
      if (erro.status === 404) {
        fecharDialogo($('dlg-excluir'));
        tratarErroOperacao(erro);
      } else {
        $('erro-excluir').textContent = erro.message;
      }
    } finally {
      botao.disabled = false;
      botao.textContent = 'Excluir';
    }
  }

  function iniciar() {
    construirFormulario();
    Api.aoExpirar(erro => mostrarLogin(erro && erro.codigo === 'SESSAO_EXPIRADA' ? 'Sua sessão expirou. Faça login novamente.' : 'Sua sessão não é mais válida. Faça login novamente.'));

    $('form-login').addEventListener('submit', aoEnviarLogin);
    $('btn-sair').addEventListener('click', () => {
      Api.logout();
      mostrarLogin();
    });
    $('btn-novo').addEventListener('click', () => abrirFormulario(null));
    $('form-busca').addEventListener('submit', e => {
      e.preventDefault();
      estado.busca = $('busca').value.trim();
      estado.pagina = 1;
      carregar();
    });
    $('btn-limpar').addEventListener('click', () => {
      $('busca').value = '';
      estado.busca = '';
      estado.pagina = 1;
      carregar();
    });
    $('form-cliente').addEventListener('submit', aoEnviarFormulario);
    $('btn-cancelar-form').addEventListener('click', () => fecharDialogo($('dlg-form')));
    $('btn-fechar-detalhe').addEventListener('click', () => fecharDialogo($('dlg-detalhe')));
    $('btn-cancelar-excluir').addEventListener('click', () => fecharDialogo($('dlg-excluir')));
    $('btn-confirmar-excluir').addEventListener('click', confirmarExclusao);

    const sessao = Api.lerSessao();
    if (sessao) entrarNoSistema(sessao);
    else mostrarLogin();
  }

  iniciar();
})();
