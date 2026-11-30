import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE = 'cache-clientes';
const MAXIMO = 30;

export const chaveLista = (pagina, busca) => pagina + '|' + (busca || '');

async function lerTudo() {
  try {
    return JSON.parse((await AsyncStorage.getItem(CHAVE)) || '{}');
  } catch {
    return {};
  }
}

export async function salvarLista(chave, resposta) {
  try {
    const tudo = await lerTudo();
    tudo[chave] = { resposta, salvoEm: Date.now() };
    const ordenadas = Object.entries(tudo).sort((a, b) => b[1].salvoEm - a[1].salvoEm).slice(0, MAXIMO);
    await AsyncStorage.setItem(CHAVE, JSON.stringify(Object.fromEntries(ordenadas)));
  } catch {}
}

export async function lerListaSalva(chave) {
  const tudo = await lerTudo();
  return tudo[chave] || null;
}

export async function limparCache() {
  try {
    await AsyncStorage.removeItem(CHAVE);
  } catch {}
}
