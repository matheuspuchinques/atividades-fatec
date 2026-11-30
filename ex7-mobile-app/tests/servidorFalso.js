const clientesIniciais = () =>
  Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    nome: `Cliente ${String(i + 1).padStart(2, '0')}`,
    email: `c${i + 1}@exemplo.com`,
    documento: '52998224725',
    telefone: null,
    cep: '13465000',
    cidade: 'Americana',
    uf: 'SP',
    data_nascimento: '1990-05-17',
    categoria: i % 4 === 0 ? 'vip' : 'regular',
    limite_credito: 1500.5,
    criado_em: '2026-10-26 10:00:00',
    atualizado_em: '2026-10-26 10:00:00'
  }));

function criarServidorFalso({ expiraEmSegundos = 3600 } = {}) {
  const estado = { clientes: clientesIniciais(), proximoId: 21, chamadas: [], derrubado: false, tokenValido: 'token-valido' };

  const resposta = (status, corpo) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (corpo === null) throw new Error('sem corpo');
      return corpo;
    }
  });
  const erro = (status, codigo, mensagem, detalhes) => resposta(status, { erro: { codigo, mensagem, ...(detalhes ? { detalhes } : {}) } });

  async function fetchFalso(url, opcoes = {}) {
    estado.chamadas.push({ url, metodo: opcoes.method || 'GET' });
    if (estado.derrubado) throw new TypeError('Network request failed');
    const u = new URL(url);
    const metodo = opcoes.method || 'GET';
    const corpo = opcoes.body ? JSON.parse(opcoes.body) : null;

    if (u.pathname === '/auth/login') {
      if (corpo.email === 'admin@fatec.local' && corpo.senha === 'admin123') {
        return resposta(200, { token: estado.tokenValido, tipo: 'Bearer', expiraEm: expiraEmSegundos, usuario: { id: 1, nome: 'Administrador', email: corpo.email } });
      }
      return erro(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha incorretos.');
    }

    const auth = (opcoes.headers && opcoes.headers.Authorization) || '';
    if (auth !== 'Bearer ' + estado.tokenValido) return erro(401, 'TOKEN_INVALIDO', 'Token inválido.');

    const m = /^\/clientes(?:\/(\d+))?$/.exec(u.pathname);
    if (!m) return erro(404, 'ROTA_NAO_ENCONTRADA', 'Rota não existe.');
    const id = m[1] ? Number(m[1]) : null;

    if (!id && metodo === 'GET') {
      const busca = (u.searchParams.get('busca') || '').toLowerCase();
      const pagina = Number(u.searchParams.get('pagina') || 1);
      const limite = Number(u.searchParams.get('limite') || 10);
      const filtrados = estado.clientes.filter(c => !busca || c.nome.toLowerCase().includes(busca) || c.email.includes(busca));
      const totalPaginas = Math.max(1, Math.ceil(filtrados.length / limite));
      return resposta(200, { dados: filtrados.slice((pagina - 1) * limite, pagina * limite), paginacao: { pagina, limite, total: filtrados.length, totalPaginas } });
    }
    if (!id && metodo === 'POST') {
      if (estado.clientes.some(c => c.email === corpo.email)) return erro(409, 'CONFLITO', 'Já existe.', { email: 'Já existe um cliente com este valor.' });
      const novo = { id: estado.proximoId++, ...corpo, criado_em: '2026-11-29 09:00:00', atualizado_em: '2026-11-29 09:00:00' };
      estado.clientes.push(novo);
      return resposta(201, novo);
    }
    const atual = estado.clientes.find(c => c.id === id);
    if (!atual) return erro(404, 'NAO_ENCONTRADO', `Cliente ${id} não encontrado.`);
    if (metodo === 'GET') return resposta(200, atual);
    if (metodo === 'PUT') {
      Object.assign(atual, corpo);
      return resposta(200, atual);
    }
    if (metodo === 'DELETE') {
      estado.clientes = estado.clientes.filter(c => c.id !== id);
      return resposta(204, null);
    }
    return erro(405, 'METODO', 'Método não permitido.');
  }

  return { estado, fetchFalso };
}

module.exports = { criarServidorFalso };
