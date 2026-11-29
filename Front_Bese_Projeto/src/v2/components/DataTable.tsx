import { useState, useCallback, type ReactNode } from 'react';

export type Density = 'comfortable' | 'compact';

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  className?: string;
}

/** Tabela com cabeçalho sticky, densidade, scroll horizontal contido,
 * linha clicável acessível, estados loading/empty/error. */
export function DataTable<T>({
  columns,
  data,
  density = 'comfortable',
  loading = false,
  error,
  onRetry,
  onRowClick,
  className = '',
}: {
  columns: Column<T>[];
  data: T[];
  density?: Density;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  className?: string;
}) {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  const rowDensity = density === 'compact' ? 'text-xs' : 'text-sm';
  const cellPadding = density === 'compact' ? 'px-3 py-1' : 'px-4 py-2';

  const handleRowClick = useCallback(
    (row: T) => {
      if (onRowClick) onRowClick(row);
    },
    [onRowClick]
  );

  // Estado de erro
  if (error) {
    return (
      <div className={`bg-ui-danger-soft border border-ui-danger rounded-ui-md p-4 ${className}`}>
        <h3 className="text-sm font-bold text-ui-danger">Erro ao carregar dados</h3>
        <p className="mt-1 text-xs text-ui-danger">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-3 px-3 py-1.5 rounded-lg border border-ui-danger text-ui-danger hover:bg-ui-danger/10 transition-colors"
          >
            Tentar novamente
          </button>
        )}
      </div>
    );
  }

  // Estado vazio
  if (data.length === 0 && !loading) {
    return (
      <div className={`bg-ui-surface border border-ui-border rounded-ui-md p-8 text-center ${className}`}>
        <p className="text-ui-muted">Nenhum registro encontrado.</p>
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto border border-ui-border rounded-ui-md ${className}`}>
      {/* Loading skeleton */}
      {loading && (
        <div className="p-4">
          <div className="flex gap-4">
            <div className="h-8 w-32 bg-ui-surface-2 rounded animate-pulse" />
            <div className="h-8 w-48 bg-ui-surface-2 rounded animate-pulse" />
            <div className="h-8 w-32 bg-ui-surface-2 rounded animate-pulse" />
          </div>
          <div className="mt-3 flex gap-4">
            <div className="h-4 w-64 bg-ui-surface-2 rounded animate-pulse" />
            <div className="h-4 w-full bg-ui-surface-2 rounded animate-pulse" />
          </div>
        </div>
      )}

      {/* Tabela */}
      {!loading && data.length > 0 && (
        <table className="w-full border-collapse text-ui-text">
          <thead>
            <tr className="border-b border-ui-border bg-ui-surface-2 sticky top-0 z-10">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`${cellPadding} text-left text-[10px] uppercase tracking-widest font-bold text-ui-muted ${col.className || ''}`}
                >
                  {col.label}
                </th>
              ))}
              {onRowClick && <th className={`${cellPadding} w-8`} />}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIdx) => {
              const isHovered = hoveredRow === rowIdx;
              return (
                <tr
                  key={rowIdx}
                  onMouseEnter={() => setHoveredRow(rowIdx)}
                  onMouseLeave={() => setHoveredRow(null)}
                  onClick={() => handleRowClick(row)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleRowClick(row);
                    }
                  }}
                  tabIndex={onRowClick ? 0 : -1}
                  role={onRowClick ? 'button' : undefined}
                  aria-label={onRowClick ? `Selecionar linha ${rowIdx + 1}` : undefined}
                  className={`border-b border-ui-border/50 transition-colors ${
                    isHovered ? 'bg-ui-surface-2' : ''
                  } ${onRowClick ? 'hover:bg-ui-primary/5 cursor-pointer' : ''}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`${cellPadding} ${rowDensity} ${col.className || ''}`}
                    >
                      {col.render ? col.render(row) : String(row[col.key as keyof T])}
                    </td>
                  ))}
                  {onRowClick && (
                    <td className={`${cellPadding} text-right`}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRowClick(row);
                        }}
                        className="p-1.5 text-ui-muted hover:text-ui-primary focus-visible:ring-2 focus-visible:ring-ui-ring"
                        aria-label="Selecionar linha"
                      >
                        →
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default DataTable;
