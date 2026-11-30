import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

export default function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const cancelar = NetInfo.addEventListener(estado => setOnline(estado.isConnected !== false));
    return cancelar;
  }, []);
  return online;
}
