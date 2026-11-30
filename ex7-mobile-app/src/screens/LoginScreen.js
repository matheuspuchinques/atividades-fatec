import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Botao from '../components/Botao';
import Campo from '../components/Campo';
import Banner from '../components/Banner';
import { useAuth } from '../auth/AuthContext';
import { chaveDeErro } from '../api/http';
import { cores } from '../tema';

export default function LoginScreen({ navigation }) {
  const { t } = useTranslation();
  const { entrar, aviso } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [carregando, setCarregando] = useState(false);

  const enviar = async () => {
    const novos = {};
    if (!email.trim()) novos.email = t('login.erroEmail');
    if (!senha) novos.senha = t('login.erroSenha');
    setErros(novos);
    setErroGeral(null);
    if (Object.keys(novos).length) return;
    setCarregando(true);
    try {
      await entrar(email.trim(), senha);
    } catch (erro) {
      setErroGeral(t(chaveDeErro(erro)));
      setCarregando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={estilos.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={estilos.marca}>{t('app.nome')}</Text>
        <Text style={estilos.titulo}>{t('login.titulo')}</Text>
        <Text style={estilos.suave}>{t('login.subtitulo')}</Text>
        {aviso === 'expirada' && <Banner tipo="erro" texto={t('api.sessaoExpirada')} />}
        {erroGeral && <Banner tipo="erro" texto={erroGeral} />}
        <View style={estilos.formulario}>
          <Campo rotulo={t('login.email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" erro={erros.email} />
          <Campo rotulo={t('login.senha')} value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" autoComplete="password" erro={erros.senha} onSubmitEditing={enviar} />
          <Botao titulo={carregando ? t('login.entrando') : t('login.entrar')} onPress={enviar} desabilitado={carregando} />
        </View>
        <Botao titulo={t('comum.idioma')} variante="secundario" onPress={() => navigation.navigate('Config')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.papel },
  conteudo: { padding: 24, gap: 16, flexGrow: 1, justifyContent: 'center' },
  marca: { fontSize: 16, fontWeight: '700', color: cores.verde },
  titulo: { fontSize: 32, fontWeight: '700', color: cores.verdeEscuro },
  suave: { fontSize: 15, color: cores.suave },
  formulario: { gap: 14 }
});
