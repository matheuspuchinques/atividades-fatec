import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Localization from 'expo-localization';
import * as NetInfoMock from '@react-native-community/netinfo';
import i18n from 'i18next';
import App from '../App';
import { criarServidorFalso } from './servidorFalso';

let servidor;

async function abrirApp() {
  await render(<App />);
}

async function entrar() {
  await fireEvent.changeText(await screen.findByLabelText('E-mail'), 'admin@fatec.local');
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'admin123');
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  await screen.findByText('Cliente 01');
}

beforeEach(async () => {
  jest.useRealTimers();
  servidor = criarServidorFalso();
  global.fetch = jest.fn(servidor.fetchFalso);
  await AsyncStorage.clear();
  SecureStore.__memoria.clear();
  Localization.getLocales.mockReturnValue([{ languageTag: 'pt-BR', languageCode: 'pt' }]);
  NetInfoMock.__definirConexao(true);
  if (i18n.isInitialized) await i18n.changeLanguage('pt-BR');
});

test('login valida campos vazios e mostra erro de credenciais', async () => {
  await abrirApp();
  await fireEvent.press(await screen.findByRole('button', { name: 'Entrar' }));
  expect(await screen.findByText('Informe o e-mail.')).toBeTruthy();
  expect(screen.getByText('Informe a senha.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('E-mail'), 'admin@fatec.local');
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'errada');
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByText('E-mail ou senha incorretos.')).toBeTruthy();
});

test('login com sucesso guarda o token de forma segura e lista os clientes', async () => {
  await abrirApp();
  await entrar();
  expect(screen.getByText('20 clientes')).toBeTruthy();
  const guardado = JSON.parse(SecureStore.__memoria.get('sessao'));
  expect(guardado.token).toBe('token-valido');
  const chamadaLista = global.fetch.mock.calls.find(([url]) => url.includes('/clientes?'));
  expect(chamadaLista[1].headers.Authorization).toBe('Bearer token-valido');
});

test('a interface segue o idioma do aparelho (inglês) e a troca manual vale na hora', async () => {
  Localization.getLocales.mockReturnValue([{ languageTag: 'en-US', languageCode: 'en' }]);
  await abrirApp();
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Language' }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'Español' }));
  await waitFor(() => expect(i18n.language).toBe('es'));
  expect(await screen.findByText('Idioma cambiado.')).toBeTruthy();
  expect(await AsyncStorage.getItem('preferencia-idioma')).toBe('es');
});

test('paginação carrega mais clientes ao chegar ao fim da lista', async () => {
  await abrirApp();
  await entrar();
  expect(screen.getByTestId('lista-clientes').props.data.length).toBe(15);
  await act(async () => {
    screen.getByTestId('lista-clientes').props.onEndReached();
  });
  await waitFor(() => expect(screen.getByTestId('lista-clientes').props.data.length).toBe(20));
  expect(global.fetch.mock.calls.some(([url]) => url.includes('pagina=2'))).toBe(true);
});

test('pesquisa filtra a lista pela API', async () => {
  await abrirApp();
  await entrar();
  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'Cliente 07');
  await fireEvent(screen.getByLabelText('Buscar'), 'submitEditing');
  expect(await screen.findByText('1 cliente')).toBeTruthy();
  expect(screen.queryByText('Cliente 08')).toBeNull();
});

test('sem conexão: mostra os dados salvos em cache com aviso', async () => {
  await abrirApp();
  await entrar();
  await waitFor(async () => expect(await AsyncStorage.getItem('cache-clientes')).toBeTruthy());
  await act(async () => {
    servidor.estado.derrubado = true;
    NetInfoMock.__definirConexao(false);
  });
  await act(async () => {
    screen.getByTestId('lista-clientes').props.refreshControl.props.onRefresh();
  });
  expect(await screen.findByText('Sem conexão com a internet.')).toBeTruthy();
  expect(await screen.findByText(/Mostrando dados salvos em/)).toBeTruthy();
  expect(screen.getByText('Cliente 01')).toBeTruthy();
});

test('API fora do ar sem cache mostra erro amigável e permite tentar de novo', async () => {
  await abrirApp();
  await fireEvent.changeText(await screen.findByLabelText('E-mail'), 'admin@fatec.local');
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'admin123');
  servidor.estado.derrubado = true;
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByText('Não foi possível conectar ao servidor. Verifique se a API está no ar.')).toBeTruthy();
  servidor.estado.derrubado = false;
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByText('Cliente 01')).toBeTruthy();
  servidor.estado.derrubado = true;
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Novo cliente' }));
  });
  expect(screen.getByText('Novo cliente')).toBeTruthy();
});

test('cadastro: valida o formulário, trata duplicidade e salva', async () => {
  await abrirApp();
  await entrar();
  await fireEvent.press(screen.getByRole('button', { name: 'Novo cliente' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Corrija os campos destacados.')).toBeTruthy();
  expect(screen.getAllByText('Preencha este campo.').length).toBeGreaterThan(3);

  await fireEvent.changeText(screen.getByLabelText('Nome completo'), 'Maria Nova');
  await fireEvent.changeText(screen.getByLabelText('E-mail'), 'c1@exemplo.com');
  await fireEvent.changeText(screen.getByLabelText('CPF ou CNPJ'), '52998224725');
  await fireEvent.changeText(screen.getByLabelText('CEP'), '13465000');
  await fireEvent.changeText(screen.getByLabelText('Nascimento ou fundação'), '17051990');
  await fireEvent.changeText(screen.getByLabelText('Limite de crédito (R$)'), '900,50');
  expect(screen.getByLabelText('CPF ou CNPJ').props.value).toBe('529.982.247-25');
  expect(screen.getByLabelText('Nascimento ou fundação').props.value).toBe('17/05/1990');
  await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Já existe um cliente com este valor.')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('E-mail'), 'maria.nova@exemplo.com');
  await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(servidor.estado.clientes.some(c => c.email === 'maria.nova@exemplo.com')).toBe(true));
  const criado = servidor.estado.clientes.find(c => c.email === 'maria.nova@exemplo.com');
  expect(criado.documento).toBe('52998224725');
  expect(criado.data_nascimento).toBe('1990-05-17');
  expect(criado.limite_credito).toBe(900.5);
  expect(await screen.findByText('21 clientes')).toBeTruthy();
});

test('detalhe e edição usam a API e exclusão pede confirmação', async () => {
  const { Alert } = require('react-native');
  const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await abrirApp();
  await entrar();
  await fireEvent.press(screen.getByText('Cliente 02'));
  expect(await screen.findByText('17/05/1990')).toBeTruthy();
  expect(screen.getByText('Cadastrado em')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Editar' }));
  const campoNome = await screen.findByLabelText('Nome completo');
  await waitFor(() => expect(campoNome.props.value).toBe('Cliente 02'));
  await fireEvent.changeText(campoNome, 'Cliente Editado');
  await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(servidor.estado.clientes.find(c => c.id === 2).nome).toBe('Cliente Editado'));
  await waitFor(() => expect(screen.getAllByText('Cliente Editado').length).toBeGreaterThan(0));
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));
  });
  expect(alerta).toHaveBeenCalled();
  const [titulo, texto, botoes] = alerta.mock.calls[0];
  expect(titulo).toBe('Excluir cliente');
  expect(texto).toBe('Excluir Cliente Editado? Esta ação não pode ser desfeita.');
  await act(async () => {
    await botoes.find(b => b.style === 'destructive').onPress();
  });
  await waitFor(() => expect(servidor.estado.clientes.some(c => c.id === 2)).toBe(false));
  expect(await screen.findByText('19 clientes')).toBeTruthy();
  alerta.mockRestore();
});

test('token recusado pela API (401) devolve ao login com aviso e limpa os dados', async () => {
  await abrirApp();
  await entrar();
  servidor.estado.tokenValido = 'outro-token';
  await act(async () => {
    await fireEvent.press(screen.getByText('Cliente 03'));
  });
  expect(await screen.findByText('Sua sessão expirou. Entre novamente.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeTruthy();
  expect(SecureStore.__memoria.has('sessao')).toBe(false);
  expect(await AsyncStorage.getItem('cache-clientes')).toBeNull();
});

test('sessão salva e ainda válida pula o login; sessão vencida é descartada', async () => {
  SecureStore.__memoria.set('sessao', JSON.stringify({ token: 'token-valido', expiraEm: Date.now() + 60000, usuario: { id: 1, nome: 'Administrador', email: 'admin@fatec.local' } }));
  await abrirApp();
  expect(await screen.findByText('Cliente 01')).toBeTruthy();
});

test('sessão vencida no armazenamento exige novo login', async () => {
  SecureStore.__memoria.set('sessao', JSON.stringify({ token: 'token-valido', expiraEm: Date.now() - 1000, usuario: { id: 1, nome: 'A', email: 'a@a.com' } }));
  await abrirApp();
  expect(await screen.findByRole('button', { name: 'Entrar' })).toBeTruthy();
  expect(SecureStore.__memoria.has('sessao')).toBe(false);
});
