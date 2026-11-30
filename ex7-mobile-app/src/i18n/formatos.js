import i18n, { IDIOMAS, PADRAO } from './index';

const localeIntl = () => (IDIOMAS[i18n.language] || IDIOMAS[PADRAO]).intl;

export function formatarMoeda(valor, moeda = 'BRL') {
  return new Intl.NumberFormat(localeIntl(), { style: 'currency', currency: moeda }).format(valor);
}

export function formatarNumero(valor, opcoes) {
  return new Intl.NumberFormat(localeIntl(), opcoes).format(valor);
}

export function formatarData(iso) {
  return new Intl.DateTimeFormat(localeIntl(), { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
}

export function formatarDataExtensa(data) {
  return new Intl.DateTimeFormat(localeIntl(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(data);
}
