export function aplicarMascara(digitos, padrao) {
  let saida = '';
  let i = 0;
  for (const ch of padrao) {
    if (i >= digitos.length) break;
    saida += ch === '#' ? digitos[i++] : ch;
  }
  return saida;
}

export const MASCARAS = {
  documento: v => {
    const d = v.replace(/\D/g, '').slice(0, 14);
    return aplicarMascara(d, d.length <= 11 ? '###.###.###-##' : '##.###.###/####-##');
  },
  telefone: v => {
    const d = v.replace(/\D/g, '').slice(0, 11);
    return aplicarMascara(d, d.length <= 10 ? '(##) ####-####' : '(##) #####-####');
  },
  cep: v => aplicarMascara(v.replace(/\D/g, '').slice(0, 8), '#####-###'),
  data: v => aplicarMascara(v.replace(/\D/g, '').slice(0, 8), '##/##/####')
};

export function dataParaISO(texto, idioma) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (!m) return texto;
  const [, a, b, ano] = m;
  const dia = idioma === 'en' ? b : a;
  const mes = idioma === 'en' ? a : b;
  return `${ano}-${mes}-${dia}`;
}

export function isoParaData(iso, idioma) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  const [, ano, mes, dia] = m;
  return idioma === 'en' ? `${mes}/${dia}/${ano}` : `${dia}/${mes}/${ano}`;
}
