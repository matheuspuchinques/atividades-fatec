import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Botao from '../components/Botao';
import Banner from '../components/Banner';
import { useAuth } from '../auth/AuthContext';
import { useDados } from '../dados/DadosContext';
import { chaveDeErro } from '../api/http';
import { formatarData, formatarMoeda } from '../i18n/formatos';
import Validacao from '../utils/validacao';
import { cores } from '../tema';

export default function DetalheScreen({ navigation, route }) {
  const { t, i18n } = useTranslation();
  const { api } = useAuth();
  const { invalidar, versao } = useDados();
  const { id } = route.params;
  const [cliente, setCliente] = useState(null);
  const [erro, setErro] = useState(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      setCliente(await api.obter(id));
    } catch (e) {
      if (e.codigo === 'SESSAO_EXPIRADA') return;
      setErro(e);
    }
  }, [api, id]);

  useEffect(() => {
    carregar();
  }, [carregar, versao]);

  const excluir = () => {
    Alert.alert(t('detalhe.confirmarTitulo'), t('detalhe.confirmarTexto', { nome: cliente.nome }), [
      { text: t('comum.cancelar'), style: 'cancel' },
      {
        text: t('comum.excluir'),
        style: 'destructive',
        onPress: async () => {
          setExcluindo(true);
          try {
            await api.excluir(id);
            invalidar();
            navigation.goBack();
          } catch (e) {
            setExcluindo(false);
            if (e.codigo === 'SESSAO_EXPIRADA') return;
            if (e.status === 404) {
              invalidar();
              navigation.goBack();
              return;
            }
            setErro(e);
          }
        }
      }
    ]);
  };

  if (erro && !cliente) {
    return (
      <View style={estilos.centro}>
        <Banner tipo="erro" texto={t(chaveDeErro(erro))} />
        <Botao titulo={t('comum.tentarNovamente')} onPress={carregar} />
      </View>
    );
  }

  if (!cliente) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={cores.verde} accessibilityLabel={t('comum.carregando')} />
      </View>
    );
  }

  const linhas = [
    ['detalhe.nome', cliente.nome],
    ['detalhe.email', cliente.email],
    ['detalhe.documento', Validacao.formatarDocumento(cliente.documento)],
    ['detalhe.telefone', cliente.telefone ? Validacao.formatarTelefone(cliente.telefone) : '-'],
    ['detalhe.cep', Validacao.formatarCep(cliente.cep)],
    ['detalhe.cidade', cliente.cidade ? cliente.cidade + (cliente.uf ? ' / ' + cliente.uf : '') : '-'],
    ['detalhe.nascimento', formatarData(cliente.data_nascimento)],
    ['detalhe.categoria', t('categorias.' + cliente.categoria)],
    ['detalhe.limite', formatarMoeda(cliente.limite_credito)],
    ['detalhe.cadastro', formatarData(cliente.criado_em.slice(0, 10))]
  ];

  return (
    <ScrollView contentContainerStyle={estilos.conteudo} key={i18n.language}>
      {erro && <Banner tipo="erro" texto={t(chaveDeErro(erro))} />}
      <View style={estilos.cartao}>
        {linhas.map(([chave, valor]) => (
          <View key={chave} style={estilos.linha}>
            <Text style={estilos.rotulo}>{t(chave)}</Text>
            <Text style={estilos.valor}>{valor}</Text>
          </View>
        ))}
      </View>
      <Botao titulo={t('comum.editar')} onPress={() => navigation.navigate('Form', { id })} desabilitado={excluindo} />
      <Botao titulo={excluindo ? t('comum.carregando') : t('comum.excluir')} variante="perigo" onPress={excluir} desabilitado={excluindo} />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: cores.papel },
  conteudo: { padding: 16, gap: 12, backgroundColor: cores.papel, flexGrow: 1 },
  cartao: { backgroundColor: cores.cartao, borderRadius: 12, borderWidth: 1, borderColor: cores.borda, padding: 16, gap: 12 },
  linha: { gap: 2 },
  rotulo: { fontSize: 13, color: cores.suave },
  valor: { fontSize: 16, fontWeight: '600', color: cores.tinta }
});
