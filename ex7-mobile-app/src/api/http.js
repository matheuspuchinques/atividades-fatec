import NetInfo from '@react-native-community/netinfo';
import { API_URL, TIMEOUT_MS } from '../config';

export class ErroApi extends Error {
  constructor(status, codigo, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
    this.detalhes = detalhes;
  }
}

export async function requisitar(metodo, caminho, { corpo, token } = {}) {
  const rede = await NetInfo.fetch();
  if (rede.isConnected === false) throw new ErroApi(0, 'SEM_INTERNET', 'Sem conexão com a internet.');

  const controle = new AbortController();
  const temporizador = setTimeout(() => controle.abort(), TIMEOUT_MS);
  let resposta;
  try {
    resposta = await fetch(API_URL + caminho, {
      method: metodo,
      headers: { ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: controle.signal
    });
  } catch (e) {
    throw new ErroApi(0, e && e.name === 'AbortError' ? 'TIMEOUT' : 'SEM_CONEXAO', 'Falha de rede.');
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
    throw new ErroApi(resposta.status, (e && e.codigo) || 'ERRO', (e && e.mensagem) || 'Erro ' + resposta.status, e && e.detalhes);
  }
  return dados;
}

export function chaveDeErro(erro) {
  switch (erro && erro.codigo) {
    case 'SEM_INTERNET': return 'api.semInternet';
    case 'SEM_CONEXAO': return 'api.semConexao';
    case 'TIMEOUT': return 'api.timeout';
    case 'SESSAO_EXPIRADA':
    case 'TOKEN_EXPIRADO':
    case 'TOKEN_INVALIDO':
    case 'NAO_AUTORIZADO': return 'api.sessaoExpirada';
    case 'NAO_ENCONTRADO': return 'api.naoEncontrado';
    case 'CREDENCIAIS_INVALIDAS': return 'login.credenciais';
    case 'TENTATIVAS_EXCESSIVAS': return 'api.tentativas';
    default: return erro && erro.status >= 500 ? 'api.erroServidor' : 'api.erroGenerico';
  }
}
