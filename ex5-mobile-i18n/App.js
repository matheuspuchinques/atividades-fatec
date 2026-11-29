import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { iniciarI18n, sincronizarComAparelho } from './src/i18n';
import HomeScreen from './src/screens/HomeScreen';
import ConfigScreen from './src/screens/ConfigScreen';
import { cores } from './src/tema';

const Pilha = createNativeStackNavigator();

function Rotas() {
  const { t } = useTranslation();
  return (
    <Pilha.Navigator screenOptions={{ headerStyle: { backgroundColor: cores.verdeEscuro }, headerTintColor: '#fff' }}>
      <Pilha.Screen name="Home" component={HomeScreen} options={{ title: t('home.titulo') }} />
      <Pilha.Screen name="Config" component={ConfigScreen} options={{ title: t('config.titulo') }} />
    </Pilha.Navigator>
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

  if (!pronto) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={cores.verde} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Rotas />
    </NavigationContainer>
  );
}
