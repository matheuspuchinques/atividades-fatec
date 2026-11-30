jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

jest.mock('expo-secure-store', () => {
  const memoria = new Map();
  return {
    getItemAsync: jest.fn(async chave => (memoria.has(chave) ? memoria.get(chave) : null)),
    setItemAsync: jest.fn(async (chave, valor) => {
      memoria.set(chave, valor);
    }),
    deleteItemAsync: jest.fn(async chave => {
      memoria.delete(chave);
    }),
    __memoria: memoria
  };
});

jest.mock('@react-native-community/netinfo', () => {
  let ouvintes = [];
  const estado = { isConnected: true };
  return {
    __esModule: true,
    default: {
      fetch: jest.fn(async () => ({ ...estado })),
      addEventListener: jest.fn(f => {
        ouvintes.push(f);
        f({ ...estado });
        return () => {
          ouvintes = ouvintes.filter(o => o !== f);
        };
      })
    },
    __definirConexao: conectado => {
      estado.isConnected = conectado;
      ouvintes.forEach(f => f({ ...estado }));
    }
  };
});

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageTag: 'pt-BR', languageCode: 'pt' }])
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { apiUrl: 'http://api.teste' } } }
}));

const { configure } = require('@testing-library/react-native');
configure({ defaultIncludeHiddenElements: true });
