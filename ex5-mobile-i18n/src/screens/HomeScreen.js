import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Botao from '../components/Botao';
import { IDIOMAS, idiomaDoAparelho } from '../i18n';
import { formatarData, formatarDataExtensa, formatarMoeda, formatarNumero } from '../i18n/formatos';
import { cores } from '../tema';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function HomeScreen({ navigation }) {
  const { t, i18n } = useTranslation();
  const [itens, setItens] = useState(1);
  const [email, setEmail] = useState('');
  const [mensagem, setMensagem] = useState(null);

  const validar = () => {
    const valor = email.trim();
    if (!valor) setMensagem({ tipo: 'erro', texto: t('form.erroVazio') });
    else if (!EMAIL.test(valor)) setMensagem({ tipo: 'erro', texto: t('form.erroInvalido') });
    else setMensagem({ tipo: 'ok', texto: t('form.sucesso') });
  };

  return (
    <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
      <Text style={estilos.titulo}>{t('app.nome')}</Text>
      <Text style={estilos.texto}>{t('home.boasVindas')}</Text>
      <Text style={estilos.suave}>{t('home.idiomaEmUso', { idioma: IDIOMAS[i18n.language]?.nome })}</Text>
      <Text style={estilos.suave}>{t('home.idiomaAparelho', { idioma: IDIOMAS[idiomaDoAparelho()].nome })}</Text>
      <Botao titulo={t('home.mudarIdioma')} onPress={() => navigation.navigate('Config')} />

      <View style={estilos.cartao}>
        <Text style={estilos.subtitulo}>{t('home.formatosTitulo')}</Text>
        <Linha rotulo={t('home.hoje')} valor={formatarDataExtensa(new Date())} />
        <Linha rotulo={t('home.dataExemplo')} valor={formatarData('2026-10-26')} />
        <Linha rotulo={t('home.numero')} valor={formatarNumero(1234567.891)} />
        <Linha rotulo={t('home.moeda')} valor={formatarMoeda(1234.56)} />
      </View>

      <View style={estilos.cartao}>
        <Text style={estilos.subtitulo}>{t('home.itensTitulo')}</Text>
        <Text style={estilos.destaque}>{t('home.itens', { count: itens })}</Text>
        <View style={estilos.linhaBotoes}>
          <View style={estilos.fluxo}>
            <Botao titulo={t('home.remover')} variante="secundario" desabilitado={itens === 0} onPress={() => setItens(n => Math.max(0, n - 1))} />
          </View>
          <View style={estilos.fluxo}>
            <Botao titulo={t('home.adicionar')} onPress={() => setItens(n => n + 1)} />
          </View>
        </View>
      </View>

      <View style={estilos.cartao}>
        <Text style={estilos.subtitulo}>{t('form.titulo')}</Text>
        <Text style={estilos.rotulo}>{t('form.rotulo')}</Text>
        <TextInput
          style={estilos.campo}
          value={email}
          onChangeText={setEmail}
          placeholder={t('form.placeholder')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {mensagem && <Text style={[estilos.mensagem, mensagem.tipo === 'erro' ? estilos.erro : estilos.sucesso]}>{mensagem.texto}</Text>}
        <Botao titulo={t('form.enviar')} onPress={validar} />
      </View>

      <Botao
        titulo={t('home.mostrarAlerta')}
        variante="secundario"
        onPress={() => Alert.alert(t('home.alertaTitulo'), t('home.alertaMensagem'), [{ text: t('home.alertaOk') }])}
      />
    </ScrollView>
  );
}

function Linha({ rotulo, valor }) {
  return (
    <View style={estilos.linha}>
      <Text style={estilos.suave}>{rotulo}</Text>
      <Text style={estilos.valor}>{valor}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  conteudo: { padding: 20, gap: 16, backgroundColor: cores.papel },
  titulo: { fontSize: 28, fontWeight: '700', color: cores.verdeEscuro },
  texto: { fontSize: 16, color: cores.tinta },
  suave: { fontSize: 14, color: cores.suave },
  cartao: { backgroundColor: cores.cartao, borderRadius: 12, borderWidth: 1, borderColor: cores.borda, padding: 16, gap: 10 },
  subtitulo: { fontSize: 18, fontWeight: '700', color: cores.verdeEscuro },
  linha: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  valor: { flex: 1, textAlign: 'right', fontSize: 15, fontWeight: '600', color: cores.tinta },
  destaque: { fontSize: 24, fontWeight: '700', color: cores.tinta },
  linhaBotoes: { flexDirection: 'row', gap: 12 },
  fluxo: { flex: 1 },
  rotulo: { fontWeight: '600', color: cores.tinta },
  campo: { minHeight: 48, borderWidth: 1, borderColor: cores.suave, borderRadius: 8, paddingHorizontal: 12, fontSize: 16, backgroundColor: '#fff' },
  mensagem: { fontSize: 14 },
  erro: { color: cores.perigo },
  sucesso: { color: cores.ok }
});
