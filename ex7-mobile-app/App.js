import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { iniciarI18n, sincronizarComAparelho } from './src/i18n';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import { DadosProvider } from './src/dados/DadosContext';
import LoginScreen from './src/screens/LoginScreen';
import ListaScreen from './src/screens/ListaScreen';
import DetalheScreen from './src/screens/DetalheScreen';
import FormScreen from './src/screens/FormScreen';
import ConfigScreen from './src/screens/ConfigScreen';
import { cores } from './src/tema';

const Pilha = createNativeStackNavigator();

function AcoesDoTopo({ navigation }) {
  const { t } = useTranslation();
  const { sair } = useAuth();
  return (
    <View style={estilos.acoes}>
      <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Config')} hitSlop={8}>
        <Text style={estilos.acao}>{t('comum.idioma')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => sair()} hitSlop={8}>
        <Text style={estilos.acao}>{t('comum.sair')}</Text>
      </Pressable>
    </View>
  );
}

function Rotas() {
  const { t } = useTranslation();
  const { sessao } = useAuth();
  return (
    <Pilha.Navigator screenOptions={{ headerStyle: { backgroundColor: cores.verdeEscuro }, headerTintColor: '#fff' }}>
      {sessao ? (
        <>
          <Pilha.Screen name="Lista" component={ListaScreen} options={({ navigation }) => ({ title: t('lista.titulo'), headerRight: () => <AcoesDoTopo navigation={navigation} /> })} />
          <Pilha.Screen name="Detalhe" component={DetalheScreen} options={{ title: t('detalhe.titulo') }} />
          <Pilha.Screen name="Form" component={FormScreen} options={({ route }) => ({ title: route.params && route.params.id ? t('form.tituloEditar') : t('form.tituloNovo') })} />
        </>
      ) : (
        <Pilha.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      )}
      <Pilha.Screen name="Config" component={ConfigScreen} options={{ title: t('config.titulo') }} />
    </Pilha.Navigator>
  );
}

function Raiz() {
  const { carregando } = useAuth();
  if (carregando) return <Carregando />;
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Rotas />
    </NavigationContainer>
  );
}

function Carregando() {
  return (
    <View style={estilos.centro}>
      <ActivityIndicator size="large" color={cores.verde} />
    </View>
  );
}

export default function App() {
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    iniciarI18n().then(() => setPronto(true));
    const assinatura = AppState.addEventListener('change', estado => {
      if (estado === 'active') sincronizarComAparelho();
    });
    return () => assinatura.remove();
  }, []);

  if (!pronto) return <Carregando />;

  return (
    <AuthProvider>
      <DadosProvider>
        <Raiz />
      </DadosProvider>
    </AuthProvider>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  acoes: { flexDirection: 'row', gap: 16 },
  acao: { color: '#fff', fontWeight: '600', fontSize: 15 }
});
