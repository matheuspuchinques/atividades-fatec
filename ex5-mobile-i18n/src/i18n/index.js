import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import pt from './locales/pt.json';
import en from './locales/en.json';
import es from './locales/es.json';

export const CHAVE_IDIOMA = 'preferencia-idioma';
export const PADRAO = 'pt-BR';

export const IDIOMAS = {
  'pt-BR': { nome: 'Português (Brasil)', intl: 'pt-BR' },
  en: { nome: 'English', intl: 'en-US' },
  es: { nome: 'Español', intl: 'es-ES' }
};

const recursos = {
  'pt-BR': { translation: pt },
  en: { translation: en },
  es: { translation: es }
};

export function idiomaDoAparelho() {
  for (const local of getLocales()) {
    if (IDIOMAS[local.languageTag]) return local.languageTag;
    const mesmaLingua = Object.keys(IDIOMAS).find(codigo => codigo.split('-')[0] === local.languageCode);
    if (mesmaLingua) return mesmaLingua;
  }
  return PADRAO;
}

export async function lerPreferencia() {
  try {
    const salva = await AsyncStorage.getItem(CHAVE_IDIOMA);
    return salva && (salva === 'auto' || IDIOMAS[salva]) ? salva : 'auto';
  } catch {
    return 'auto';
  }
}

const resolver = preferencia => (preferencia === 'auto' ? idiomaDoAparelho() : preferencia);

export async function iniciarI18n() {
  const preferencia = await lerPreferencia();
  await i18n.use(initReactI18next).init({
    resources: recursos,
    lng: resolver(preferencia),
    fallbackLng: PADRAO,
    interpolation: { escapeValue: false },
    returnNull: false
  });
  return preferencia;
}

export async function definirPreferencia(preferencia) {
  await AsyncStorage.setItem(CHAVE_IDIOMA, preferencia);
  await i18n.changeLanguage(resolver(preferencia));
}

export async function sincronizarComAparelho() {
  if ((await lerPreferencia()) === 'auto') await i18n.changeLanguage(idiomaDoAparelho());
}

export default i18n;
