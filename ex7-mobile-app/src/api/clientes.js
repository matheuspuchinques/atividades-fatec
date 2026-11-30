import { ErroApi, requisitar } from './http';

export async function entrarNaApi(email, senha) {
  const r = await requisitar('POST', '/auth/login', { corpo: { email, senha } });
  return { token: r.token, expiraEm: Date.now() + r.expiraEm * 1000, usuario: r.usuario };
}

export function criarApiClientes(obterSessao, aoNaoAutorizado) {
  const chamar = async (metodo, caminho, corpo) => {
    const sessao = obterSessao();
    if (!sessao || sessao.expiraEm <= Date.now()) {
      aoNaoAutorizado();
      throw new ErroApi(401, 'SESSAO_EXPIRADA', 'Sessão expirada.');
    }
    try {
      return await requisitar(metodo, caminho, { corpo, token: sessao.token });
    } catch (erro) {
      if (erro.status === 401) aoNaoAutorizado();
      throw erro;
    }
  };

  return {
    listar: ({ pagina, limite, busca }) => {
      const params = new URLSearchParams({ pagina: String(pagina), limite: String(limite) });
      if (busca) params.set('busca', busca);
      return chamar('GET', '/clientes?' + params.toString());
    },
    obter: id => chamar('GET', '/clientes/' + id),
    criar: dados => chamar('POST', '/clientes', dados),
    atualizar: (id, dados) => chamar('PUT', '/clientes/' + id, dados),
    excluir: id => chamar('DELETE', '/clientes/' + id)
  };
}
