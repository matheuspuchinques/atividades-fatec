import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { cores } from '../tema';

export default function Campo({ rotulo, erro, obrigatorio, ...props }) {
  return (
    <View style={estilos.grupo}>
      <Text style={estilos.rotulo}>
        {rotulo}
        {obrigatorio ? <Text style={estilos.obrigatorio}> *</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor={cores.suave}
        {...props}
        style={[estilos.campo, erro ? estilos.campoErro : null]}
      />
      {erro ? <Text style={estilos.erro} accessibilityLiveRegion="polite">{erro}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: 4 },
  rotulo: { fontWeight: '600', color: cores.tinta },
  obrigatorio: { color: cores.perigo },
  campo: { minHeight: 48, borderWidth: 1, borderColor: cores.suave, borderRadius: 8, paddingHorizontal: 12, fontSize: 16, backgroundColor: '#fff', color: cores.tinta },
  campoErro: { borderColor: cores.perigo },
  erro: { color: cores.perigo, fontSize: 13 }
});
