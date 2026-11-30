import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Botao from '../components/Botao';
import Banner from '../components/Banner';
import { useAuth } from '../auth/AuthContext';
import { useDados } from '../dados/DadosContext';
import useOnline from '../hooks/useOnline';
import { chaveDeErro } from '../api/http';
import { chaveLista, lerListaSalva, salvarLista } from '../cache/clientesCache';
import { formatarMoeda } from '../i18n/formatos';
import Validacao from '../utils/validacao';
import { cores } from '../tema';

const POR_PAGINA = 15;
const SEM_REDE = ['SEM_INTERNET', 'SEM_CONEXAO', 'TIMEOUT'];

export default function ListaScreen({ navigation }) {
  const { t, i18n } = useTranslation();
  const { api } = useAuth();
  const { versao } = useDados();
  const online = useOnline();
  const [itens, setItens] = useState([]);
  const [paginacao, setPaginacao] = useState({ pagina: 0, totalPaginas: 1, total: 0 });
  const [campoBusca, setCampoBusca] = useState('');
  const [termo, setTermo] = useState('');
  const [fase, setFase] = useState('carregando');
  const [erro, setErro] = useState(null);
  const [erroMais, setErroMais] = useState(false);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [atualizando, setAtualizando] = useState(false);
  const [salvoEm, setSalvoEm] = useState(null);
  const pedido = useRef(0);

  const aplicar = (resposta, substituir) => {
    setItens(anteriores => (substituir ? resposta.dados : [...anteriores, ...resposta.dados.filter(n => !anteriores.some(a => a.id === n.id))]));
    setPaginacao(resposta.paginacao);
  };

  const buscarPagina = useCallback(
    async (pagina, substituir) => {
      const id = ++pedido.current;
      const chave = chaveLista(pagina, termo);
      try {
        const resposta = await api.listar({ pagina, limite: POR_PAGINA, busca: termo });
        if (id !== pedido.current) return;
        salvarLista(chave, resposta);
        aplicar(resposta, substituir);
        setSalvoEm(null);
        setErro(null);
        setErroMais(false);
        setFase('ok');
      } catch (e) {
        if (id !== pedido.current || e.codigo === 'SESSAO_EXPIRADA') return;
        const salvo = SEM_REDE.includes(e.codigo) ? await lerListaSalva(chave) : null;
        if (id !== pedido.current) return;
        if (salvo) {
          aplicar(salvo.resposta, substituir);
          setSalvoEm(salvo.salvoEm);
          setErro(null);
          setFase('ok');
        } else if (substituir) {
          setErro(e);
          setFase('erro');
        } else {
          setErroMais(true);
        }
      }
    },
    [api, termo]
  );

  useEffect(() => {
    setFase('carregando');
    buscarPagina(1, true);
  }, [buscarPagina, versao]);

  const carregarMais = async () => {
    if (fase !== 'ok' || carregandoMais || salvoEm || paginacao.pagina >= paginacao.totalPaginas) return;
    setCarregandoMais(true);
    setErroMais(false);
    await buscarPagina(paginacao.pagina + 1, false);
    setCarregandoMais(false);
  };

  const atualizar = async () => {
    setAtualizando(true);
    await buscarPagina(1, true);
    setAtualizando(false);
  };

  const buscar = () => setTermo(campoBusca.trim());
  const limpar = () => {
    setCampoBusca('');
    setTermo('');
  };

  const dataSalva = salvoEm ? new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : i18n.language === 'es' ? 'es-ES' : 'pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(salvoEm)) : '';

  const cabecalho = (
    <View style={estilos.cabecalho}>
      <View style={estilos.linhaBusca}>
        <TextInput
          style={estilos.busca}
          value={campoBusca}
          onChangeText={setCampoBusca}
          onSubmitEditing={buscar}
          placeholder={t('lista.buscarPlaceholder')}
          placeholderTextColor={cores.suave}
          returnKeyType="search"
          autoCapitalize="none"
          accessibilityLabel={t('lista.buscar')}
        />
        <Botao titulo={t('lista.buscar')} onPress={buscar} />
      </View>
      {termo ? <Botao titulo={t('lista.limpar')} variante="secundario" onPress={limpar} /> : null}
      {!online && <Banner texto={t('lista.offline')} />}
      {salvoEm && <Banner texto={t('lista.dadosSalvos', { data: dataSalva })} />}
      {fase === 'ok' && <Text style={estilos.resumo}>{t('lista.resumo', { count: paginacao.total })}</Text>}
    </View>
  );

  if (fase === 'carregando') {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={cores.verde} accessibilityLabel={t('comum.carregando')} />
      </View>
    );
  }

  if (fase === 'erro') {
    return (
      <View style={estilos.centro}>
        <Banner tipo="erro" texto={t(chaveDeErro(erro))} />
        <Botao titulo={t('comum.tentarNovamente')} onPress={() => { setFase('carregando'); buscarPagina(1, true); }} />
      </View>
    );
  }

  return (
    <View style={estilos.tela}>
      <FlatList
        testID="lista-clientes"
        data={itens}
        keyExtractor={item => String(item.id)}
        ListHeaderComponent={cabecalho}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} colors={[cores.verde]} />}
        onEndReached={carregarMais}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={<Text style={estilos.vazio}>{termo ? t('lista.vazioBusca', { termo }) : t('lista.vazio')}</Text>}
        ListFooterComponent={
          carregandoMais ? (
            <ActivityIndicator style={estilos.rodape} color={cores.verde} accessibilityLabel={t('lista.carregandoMais')} />
          ) : erroMais ? (
            <View style={estilos.rodape}>
              <Banner tipo="erro" texto={t('lista.erroMais')} />
              <Botao titulo={t('comum.tentarNovamente')} variante="secundario" onPress={carregarMais} />
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Detalhe', { id: item.id })} style={({ pressed }) => [estilos.cartao, pressed && estilos.pressionado]}>
            <View style={estilos.linhaTitulo}>
              <Text style={estilos.nome} numberOfLines={1}>{item.nome}</Text>
              <Text style={[estilos.selo, item.categoria === 'vip' && estilos.seloVip]}>{t('categorias.' + item.categoria)}</Text>
            </View>
            <Text style={estilos.suave}>{Validacao.formatarDocumento(item.documento)}</Text>
            <View style={estilos.linhaTitulo}>
              <Text style={estilos.suave}>{item.cidade ? item.cidade + (item.uf ? ' / ' + item.uf : '') : ''}</Text>
              <Text style={estilos.valor}>{formatarMoeda(item.limite_credito)}</Text>
            </View>
          </Pressable>
        )}
      />
      <View style={estilos.novo}>
        <Botao titulo={t('lista.novo')} onPress={() => navigation.navigate('Form', {})} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.papel },
  centro: { flex: 1, alignItems: 'stretch', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: cores.papel },
  lista: { padding: 16, paddingBottom: 96, gap: 10 },
  cabecalho: { gap: 10, marginBottom: 6 },
  linhaBusca: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  busca: { flex: 1, minHeight: 48, borderWidth: 1, borderColor: cores.suave, borderRadius: 8, paddingHorizontal: 12, fontSize: 16, backgroundColor: '#fff', color: cores.tinta },
  resumo: { color: cores.suave },
  vazio: { textAlign: 'center', color: cores.suave, padding: 24 },
  cartao: { backgroundColor: cores.cartao, borderRadius: 12, borderWidth: 1, borderColor: cores.borda, padding: 14, gap: 4 },
  pressionado: { opacity: 0.7 },
  linhaTitulo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  nome: { flex: 1, fontSize: 17, fontWeight: '700', color: cores.tinta },
  selo: { backgroundColor: cores.verdeClaro, color: cores.verdeEscuro, fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  seloVip: { backgroundColor: '#fbeccd', color: '#6b4300' },
  suave: { color: cores.suave, fontSize: 14 },
  valor: { fontWeight: '600', color: cores.tinta },
  rodape: { padding: 12, gap: 8 },
  novo: { position: 'absolute', left: 16, right: 16, bottom: 16 }
});
