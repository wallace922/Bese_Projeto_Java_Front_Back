import { useState, useCallback, useEffect } from 'react';
import type { PaginatedResponse } from '../../services/api';

/**
 * Hook genérico para listagem paginada (§T4.1 padrão lista+drawer).
 * Gerencia: dados da página, loading, erro, paginação e recarregamento.
 */
export function useListPage<T>(
  fetchPage: (page: number, size: number) => Promise<{ data: PaginatedResponse<T> | null; errorMessage: string | null }>,
  pageSize = 50
) {
  const [data, setData] = useState<T[]>([]);
  const [pageNumber, setPageNumber] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPage = useCallback(
    async (page: number) => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchPage(page, pageSize);
        if (result.data) {
          setData(Array.isArray(result.data.content) ? result.data.content : []);
          setPageNumber(result.data.pageNumber);
          setTotalElements(result.data.totalElements);
          setTotalPages(result.data.totalPages);
        } else {
          setError(result.errorMessage ?? 'Erro ao carregar lista.');
        }
      } catch (e: any) {
        setError(e?.response?.status === 429
          ? 'Muitas tentativas. Aguarde um minuto.'
          : 'Erro inesperado ao carregar a lista.');
      } finally {
        setLoading(false);
      }
    },
    [fetchPage, pageSize]
  );

  useEffect(() => {
    loadPage(0);
  }, [loadPage]);

  const goToPage = useCallback((page: number) => {
    if (page < 0 || page >= totalPages) return;
    loadPage(page);
  }, [loadPage, totalPages]);

  const refresh = useCallback(() => {
    loadPage(pageNumber);
  }, [loadPage, pageNumber]);

  return {
    data,
    pageNumber,
    totalPages,
    totalElements,
    loading,
    error,
    goToPage,
    refresh,
    isLast: pageNumber >= totalPages - 1,
  };
}

export default useListPage;
