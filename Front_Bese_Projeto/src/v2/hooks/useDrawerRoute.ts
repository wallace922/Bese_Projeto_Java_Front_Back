import { useState, useCallback } from 'react';

export type DrawerMode = 'novo' | 'editar' | 'ver' | null;

/**
 * Hook para gerenciar estado do drawer (§T4.1 padrão lista+drawer).
 * Controla: aberto/fechado, modo (novo/editar/ver) e registro selecionado.
 */
export function useDrawerRoute<T>() {
  const [mode, setMode] = useState<DrawerMode>(null);
  const [record, setRecord] = useState<T | null>(null);

  const openNovo = useCallback(() => {
    setMode('novo');
    setRecord(null);
  }, []);

  const openEditar = useCallback((item: T) => {
    setMode('editar');
    setRecord(item);
  }, []);

  const openVer = useCallback((item: T) => {
    setMode('ver');
    setRecord(item);
  }, []);

  const fechar = useCallback(() => {
    setMode(null);
    setRecord(null);
  }, []);

  return {
    mode,
    record,
    isOpen: mode !== null,
    openNovo,
    openEditar,
    openVer,
    fechar,
  };
}

export default useDrawerRoute;
