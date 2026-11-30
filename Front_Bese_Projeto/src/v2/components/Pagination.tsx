import { useCallback } from 'react';

/** Paginação base 0. Desabilita durante loading. */
export function Pagination({
  pageNumber,
  totalPages,
  totalElements,
  onPageChange,
  loading = false,
  pageSize = 50,
}: {
  pageNumber: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (page: number) => void;
  loading?: boolean;
  pageSize?: number;
}) {
  const goToPage = useCallback(
    (page: number) => {
      if (loading || page < 0 || page >= totalPages) return;
      onPageChange(page);
    },
    [loading, totalPages, onPageChange]
  );

  if (totalPages <= 1) return null;

  return (
    <nav className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-4">
      <div className="text-[13px] text-ui-muted">
        Exibindo{' '}
        <span className="font-semibold text-ui-text">
          {totalElements === 0 ? 0 : pageNumber * pageSize + 1}
        </span>{' '} a{' '}
        <span className="font-semibold text-ui-text">
          {Math.min((pageNumber + 1) * pageSize, totalElements)}
        </span>{' '}
        de {totalElements}
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => goToPage(pageNumber - 1)}
          disabled={loading || pageNumber === 0}
          className="px-3.5 py-2 rounded-ui-md text-[13px] font-medium text-ui-text bg-ui-surface border border-ui-border hover:border-ui-border-strong hover:bg-ui-surface-2 disabled:opacity-50 disabled:pointer-events-none transition-colors"
        >
          Anterior
        </button>
        <span className="px-2 text-[13px] text-ui-muted">
          Página {pageNumber + 1} de {totalPages}
        </span>
        <button
          onClick={() => goToPage(pageNumber + 1)}
          disabled={loading || pageNumber >= totalPages - 1}
          className="px-3.5 py-2 rounded-ui-md text-[13px] font-medium text-ui-text bg-ui-surface border border-ui-border hover:border-ui-border-strong hover:bg-ui-surface-2 disabled:opacity-50 disabled:pointer-events-none transition-colors"
        >
          Próxima
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
