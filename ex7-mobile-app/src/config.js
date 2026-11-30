import Constants from 'expo-constants';
import { Platform } from 'react-native';

function derivarApi() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const extra = (Constants.expoConfig && Constants.expoConfig.extra) || {};
  if (extra.apiUrl) return extra.apiUrl;
  const hostUri = Constants.expoConfig && Constants.expoConfig.hostUri;
  if (hostUri) return 'http://' + hostUri.split(':')[0] + ':3000';
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

export const API_URL = derivarApi().replace(/\/$/, '');
export const TIMEOUT_MS = 15000;
