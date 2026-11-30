import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cores } from '../tema';

export default function Banner({ tipo = 'aviso', texto, children }) {
  return (
    <View style={[estilos.caixa, estilos[tipo]]} accessibilityRole="alert">
      <Text style={[estilos.texto, tipo === 'erro' && estilos.textoErro]}>{texto}</Text>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: { padding: 12, borderRadius: 8, borderWidth: 1, gap: 8 },
  aviso: { backgroundColor: '#fff6e0', borderColor: '#e8a93a' },
  erro: { backgroundColor: '#fbeaea', borderColor: cores.perigo },
  ok: { backgroundColor: '#e6f4ec', borderColor: cores.ok },
  texto: { color: cores.tinta, fontSize: 14 },
  textoErro: { color: '#7a1f1a' }
});
