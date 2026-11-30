import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { cores } from '../tema';

export default function Botao({ titulo, onPress, variante = 'primario', desabilitado = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={({ pressed }) => [estilos.base, estilos[variante], pressed && estilos.pressionado, desabilitado && estilos.desabilitado]}
    >
      <Text style={[estilos.texto, variante !== 'primario' && estilos.textoSecundario]}>{titulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: { minHeight: 48, paddingHorizontal: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  primario: { backgroundColor: cores.verde, borderColor: cores.verde },
  secundario: { backgroundColor: 'transparent', borderColor: cores.verde },
  perigo: { backgroundColor: 'transparent', borderColor: cores.perigo },
  pressionado: { opacity: 0.8 },
  desabilitado: { opacity: 0.5 },
  texto: { color: '#fff', fontSize: 16, fontWeight: '600' },
  textoSecundario: { color: cores.verdeEscuro }
});
