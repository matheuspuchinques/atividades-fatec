import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Botao from '../components/Botao';
import Banner from '../components/Banner';
import Campo from '../components/Campo';
import { useAuth } from '../auth/AuthContext';
import { useDados } from '../dados/DadosContext';
import { chaveDeErro } from '../api/http';
import { MASCARAS, dataParaISO, isoParaData } from '../utils/mascaras';
import Validacao from '../utils/validacao';
import { cores } from '../tema';

const VAZIO = { nome: '', email: '', documento: '', telefone: '', cep: '', cidade: '', uf: '', nascimento: '', categoria: 'regular', limite: '' };

export default function FormScreen({ navigation, route }) {
  const { t, i18n } = useTranslation();
  const { api } = useAuth();
  const { invalidar } = useDados();
  const id = route.params && route.params.id;
  const [valores, setValores] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [carregando, setCarregando] = useState(Boolean(id));
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!id) return;
    let ativo = true;
    api
      .obter(id)
      .then(c => {
        if (!ativo) return;
        setValores({
          nome: c.nome,
          email: c.email,
          documento: Validacao.formatarDocumento(c.documento),
          telefone: c.telefone ? Validacao.formatarTelefone(c.telefone) : '',
          cep: Validacao.formatarCep(c.cep),
          cidade: c.cidade || '',
          uf: c.uf || '',
          nascimento: isoParaData(c.data_nascimento, i18n.language),
          categoria: c.categoria,
          limite: String(c.limite_credito)
        });
        setCarregando(false);
      })
      .catch(e => {
        if (!ativo || e.codigo === 'SESSAO_EXPIRADA') return;
        setErroGeral(t(chaveDeErro(e)));
        setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [id, api]);

  const alterar = (campo, valor, mascara) => {
    setValores(v => ({ ...v, [campo]: mascara ? MASCARAS[mascara](valor) : valor }));
    if (erros[campo]) setErros(e => ({ ...e, [campo]: undefined }));
  };

  const entrada = () => ({
    nome: valores.nome,
    email: valores.email,
    documento: valores.documento,
    telefone: valores.telefone,
    cep: valores.cep,
    cidade: valores.cidade,
    uf: valores.uf,
    data_nascimento: dataParaISO(valores.nascimento, i18n.language),
    categoria: valores.categoria,
    limite_credito: valores.limite
  });

  const paraTela = campo => (campo === 'data_nascimento' ? 'nascimento' : campo === 'limite_credito' ? 'limite' : campo);

  const salvar = async () => {
    setErroGeral(null);
    const r = Validacao.validarCliente(entrada());
    if (!r.valido) {
      setErros(Object.fromEntries(Object.entries(r.erros).map(([c, codigo]) => [paraTela(c), t('validacao.' + codigo)])));
      setErroGeral(t('form.corrija'));
      return;
    }
    setErros({});
    setSalvando(true);
    try {
      if (id) await api.atualizar(id, r.valores);
      else await api.criar(r.valores);
      invalidar();
      navigation.goBack();
    } catch (e) {
      setSalvando(false);
      if (e.codigo === 'SESSAO_EXPIRADA') return;
      if (e.detalhes && typeof e.detalhes === 'object' && (e.status === 409 || e.status === 400)) {
        setErros(Object.fromEntries(Object.entries(e.detalhes).map(([c, texto]) => [paraTela(c), e.status === 409 ? t('validacao.duplicado') : texto])));
        setErroGeral(t('form.corrija'));
      } else {
        setErroGeral(t(chaveDeErro(e)));
      }
    }
  };

  if (carregando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={cores.verde} accessibilityLabel={t('comum.carregando')} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={estilos.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        {erroGeral && <Banner tipo="erro" texto={erroGeral} />}
        <Campo rotulo={t('form.nome')} obrigatorio value={valores.nome} onChangeText={v => alterar('nome', v)} erro={erros.nome} maxLength={100} autoCapitalize="words" />
        <Campo rotulo={t('form.email')} obrigatorio value={valores.email} onChangeText={v => alterar('email', v)} erro={erros.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={120} />
        <Campo rotulo={t('form.documento')} obrigatorio value={valores.documento} onChangeText={v => alterar('documento', v, 'documento')} erro={erros.documento} keyboardType="number-pad" maxLength={18} />
        <Campo rotulo={t('form.telefone') + ' (' + t('comum.opcional') + ')'} value={valores.telefone} onChangeText={v => alterar('telefone', v, 'telefone')} erro={erros.telefone} keyboardType="phone-pad" maxLength={15} />
        <Campo rotulo={t('form.cep')} obrigatorio value={valores.cep} onChangeText={v => alterar('cep', v, 'cep')} erro={erros.cep} keyboardType="number-pad" maxLength={9} />
        <Campo rotulo={t('form.cidade') + ' (' + t('comum.opcional') + ')'} value={valores.cidade} onChangeText={v => alterar('cidade', v)} erro={erros.cidade} maxLength={80} />
        <Campo rotulo={t('form.uf') + ' (' + t('comum.opcional') + ')'} value={valores.uf} onChangeText={v => alterar('uf', v.toUpperCase().slice(0, 2))} erro={erros.uf} autoCapitalize="characters" maxLength={2} />
        <Campo
          rotulo={t('form.nascimento')}
          obrigatorio
          value={valores.nascimento}
          onChangeText={v => alterar('nascimento', v, 'data')}
          erro={erros.nascimento}
          placeholder={t('form.nascimentoPlaceholder')}
          keyboardType="number-pad"
          maxLength={10}
        />
        <View style={estilos.grupo}>
          <Text style={estilos.rotulo}>{t('form.categoria')}</Text>
          <View style={estilos.chips} accessibilityRole="radiogroup">
            {Validacao.CATEGORIAS.map(c => {
              const marcado = valores.categoria === c;
              return (
                <Pressable key={c} accessibilityRole="radio" accessibilityState={{ checked: marcado }} onPress={() => alterar('categoria', c)} style={[estilos.chip, marcado && estilos.chipMarcado]}>
                  <Text style={[estilos.chipTexto, marcado && estilos.chipTextoMarcado]}>{t('categorias.' + c)}</Text>
                </Pressable>
              );
            })}
          </View>
          {erros.categoria ? <Text style={estilos.erro}>{erros.categoria}</Text> : null}
        </View>
        <Campo rotulo={t('form.limite')} obrigatorio value={valores.limite} onChangeText={v => alterar('limite', v)} erro={erros.limite} keyboardType="decimal-pad" />
        <Botao titulo={salvando ? t('form.salvando') : t('form.salvar')} onPress={salvar} desabilitado={salvando} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.papel },
  centro: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: cores.papel },
  conteudo: { padding: 16, gap: 14, paddingBottom: 32 },
  grupo: { gap: 6 },
  rotulo: { fontWeight: '600', color: cores.tinta },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { minHeight: 44, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: cores.suave, justifyContent: 'center', backgroundColor: '#fff' },
  chipMarcado: { backgroundColor: cores.verde, borderColor: cores.verde },
  chipTexto: { color: cores.tinta, fontWeight: '600' },
  chipTextoMarcado: { color: '#fff' },
  erro: { color: cores.perigo, fontSize: 13 }
});
