import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { IDIOMAS, definirPreferencia, lerPreferencia } from '../i18n';
import { cores } from '../tema';

export default function ConfigScreen() {
  const { t } = useTranslation();
  const [preferencia, setPreferencia] = useState(null);
  const [aviso, setAviso] = useState(false);

  useEffect(() => {
    lerPreferencia().then(setPreferencia);
  }, []);

  const escolher = async valor => {
    setPreferencia(valor);
    await definirPreferencia(valor);
    setAviso(true);
  };

  const opcoes = [{ valor: 'auto', rotulo: t('config.automatico') }, ...Object.entries(IDIOMAS).map(([valor, d]) => ({ valor, rotulo: d.nome }))];

  return (
    <ScrollView contentContainerStyle={estilos.conteudo}>
      <Text style={estilos.texto}>{t('config.descricao')}</Text>
      <View style={estilos.lista} accessibilityRole="radiogroup">
        {opcoes.map(o => {
          const marcado = preferencia === o.valor;
          return (
            <Pressable key={o.valor} accessibilityRole="radio" accessibilityState={{ checked: marcado }} onPress={() => escolher(o.valor)} style={[estilos.opcao, marcado && estilos.opcaoMarcada]}>
              <View style={[estilos.bolinha, marcado && estilos.bolinhaMarcada]} />
              <Text style={estilos.rotulo}>{o.rotulo}</Text>
            </Pressable>
          );
        })}
      </View>
      {aviso && <Text style={estilos.aviso} accessibilityLiveRegion="polite">{t('config.alterado')}</Text>}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  conteudo: { padding: 20, gap: 16, backgroundColor: cores.papel, flexGrow: 1 },
  texto: { fontSize: 16, color: cores.tinta },
  lista: { gap: 10 },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.cartao },
  opcaoMarcada: { borderColor: cores.verde, backgroundColor: cores.verdeClaro },
  bolinha: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: cores.suave },
  bolinhaMarcada: { borderColor: cores.verde, backgroundColor: cores.verde },
  rotulo: { fontSize: 16, color: cores.tinta, flex: 1 },
  aviso: { color: cores.ok, fontWeight: '600' }
});
