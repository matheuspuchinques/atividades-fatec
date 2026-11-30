import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const DadosContext = createContext(null);

export function DadosProvider({ children }) {
  const [versao, setVersao] = useState(0);
  const invalidar = useCallback(() => setVersao(v => v + 1), []);
  const valor = useMemo(() => ({ versao, invalidar }), [versao, invalidar]);
  return <DadosContext.Provider value={valor}>{children}</DadosContext.Provider>;
}

export const useDados = () => useContext(DadosContext);
