import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { criarApiClientes, entrarNaApi } from '../api/clientes';
import { limparCache } from '../cache/clientesCache';

const CHAVE_SESSAO = 'sessao';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [estado, setEstado] = useState({ carregando: true, sessao: null, aviso: null });
  const sessaoRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const bruto = await SecureStore.getItemAsync(CHAVE_SESSAO);
        const salva = bruto ? JSON.parse(bruto) : null;
        if (salva && salva.expiraEm > Date.now()) {
          sessaoRef.current = salva;
          setEstado({ carregando: false, sessao: salva, aviso: null });
          return;
        }
        if (salva) await SecureStore.deleteItemAsync(CHAVE_SESSAO);
      } catch {}
      setEstado({ carregando: false, sessao: null, aviso: null });
    })();
  }, []);

  const sair = useCallback(async motivo => {
    sessaoRef.current = null;
    try {
      await SecureStore.deleteItemAsync(CHAVE_SESSAO);
    } catch {}
    await limparCache();
    setEstado({ carregando: false, sessao: null, aviso: motivo || null });
  }, []);

  useEffect(() => {
    if (!estado.sessao) return undefined;
    const restante = Math.min(estado.sessao.expiraEm - Date.now(), 2147483000);
    const t = setTimeout(() => sair('expirada'), Math.max(restante, 0) + 50);
    return () => clearTimeout(t);
  }, [estado.sessao, sair]);

  const entrar = useCallback(async (email, senha) => {
    const sessao = await entrarNaApi(email, senha);
    await SecureStore.setItemAsync(CHAVE_SESSAO, JSON.stringify(sessao));
    sessaoRef.current = sessao;
    setEstado({ carregando: false, sessao, aviso: null });
  }, []);

  const api = useMemo(() => criarApiClientes(() => sessaoRef.current, () => sair('expirada')), [sair]);

  const valor = useMemo(() => ({ ...estado, entrar, sair, api }), [estado, entrar, sair, api]);
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
