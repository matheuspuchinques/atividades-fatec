(() => {
  const CHAVE = 'sessao';
  let aoExpirar = () => {};

  class ErroApi extends Error {
    constructor(status, codigo, mensagem, detalhes) {
      super(mensagem);
      this.status = status;
      this.codigo = codigo;
      this.detalhes = detalhes;
    }
  }

  const lerSessao = () => {
    try {
      const s = JSON.parse(sessionStorage.getItem(CHAVE));
      if (s && s.token && s.expiraEm > Date.now()) return s;
    } catch {}
    sessionStorage.removeItem(CHAVE);
    return null;
  };

  const encerrar = () => sessionStorage.removeItem(CHAVE);

  async function enviar(metodo, caminho, { corpo, autenticado = true } = {}) {
    const sessao = autenticado ? lerSessao() : null;
    if (autenticado && !sessao) {
      const erro = new ErroApi(401, 'SESSAO_EXPIRADA', 'Sua sessão expirou. Faça login novamente.');
      aoExpirar(erro);
      throw erro;
    }
    const controle = new AbortController();
    const temporizador = setTimeout(() => controle.abort(), window.CONFIG.TIMEOUT_MS);
    let resposta;
    try {
      resposta = await fetch(window.CONFIG.API_URL + caminho, {
        method: metodo,
        headers: { ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(sessao ? { Authorization: 'Bearer ' + sessao.token } : {}) },
        body: corpo ? JSON.stringify(corpo) : undefined,
        signal: controle.signal
      });
    } catch (e) {
      const demorou = e && e.name === 'AbortError';
      throw new ErroApi(0, 'SEM_CONEXAO', demorou ? 'A API demorou demais para responder. Tente novamente.' : 'Não foi possível conectar à API. Verifique se ela está no ar e tente novamente.');
    } finally {
      clearTimeout(temporizador);
    }
    let dados = null;
    if (resposta.status !== 204) {
      try {
        dados = await resposta.json();
      } catch {}
    }
    if (!resposta.ok) {
      const e = dados && dados.erro;
      const erro = new ErroApi(resposta.status, (e && e.codigo) || 'ERRO', (e && e.mensagem) || 'Erro inesperado (' + resposta.status + ').', e && e.detalhes);
      if (resposta.status === 401 && autenticado) {
        encerrar();
        aoExpirar(erro);
      }
      throw erro;
    }
    return dados;
  }

  async function login(email, senha) {
    const r = await enviar('POST', '/auth/login', { corpo: { email, senha }, autenticado: false });
    sessionStorage.setItem(CHAVE, JSON.stringify({ token: r.token, expiraEm: Date.now() + r.expiraEm * 1000, usuario: r.usuario }));
    return lerSessao();
  }

  window.Api = {
    ErroApi,
    lerSessao,
    login,
    logout: encerrar,
    aoExpirar: f => {
      aoExpirar = f;
    },
    clientes: {
      listar: params => enviar('GET', '/clientes?' + new URLSearchParams(params).toString()),
      obter: id => enviar('GET', '/clientes/' + id),
      criar: dados => enviar('POST', '/clientes', { corpo: dados }),
      atualizar: (id, dados) => enviar('PUT', '/clientes/' + id, { corpo: dados }),
      excluir: id => enviar('DELETE', '/clientes/' + id)
    }
  };
})();
