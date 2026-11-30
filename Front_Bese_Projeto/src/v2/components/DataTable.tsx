import { useState, useCallback, type ReactNode } from 'react';

export type Density = 'comfortable' | 'compact';

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  className?: string;
  /** Marca colunas numéricas para alinhamento à direita com tabular-nums. */
  numeric?: boolean;
  /** Coluna fixa à direita (ex.: ações) — sempre visível mesmo com scroll horizontal. */
  stickyRight?: boolean;
}

/** Tabela com cabeçalho sticky, zebra striping, hover nítido por linha,
 * alinhamento numérico, linha clicável acessível, estados loading/empty/error. */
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

  const rowDensity = density === 'compact' ? 'text-[13px]' : 'text-[15px]';
  const cellPadding = density === 'compact' ? 'px-3 py-2.5' : 'px-4 py-3.5';

  // Colunas sticky à direita ficam em right-0; se há coluna extra de "selecionar
  // linha" (chevron, w-8) no fim, as colunas sticky deslocam para right-8 para
  // não ficarem encobertas pela célula do chevron (mesmo z-index, ordem do DOM).
  const stickyRightPos = onRowClick ? 'right-8' : 'right-0';

  const handleRowClick = useCallback(
    (row: T) => {
      if (onRowClick) onRowClick(row);
    },
    [onRowClick]
  );

  // Estado de erro
  if (error) {
    return (
      <div
        className={`rounded-ui-lg border border-ui-danger bg-ui-danger-soft p-5 shadow-ui-sm ${className}`}
      >
        <h3 className="text-[15px] font-bold text-ui-danger">Erro ao carregar dados</h3>
        <p className="mt-1 text-[13px] text-ui-danger">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-3 rounded-ui-md border border-ui-danger px-3.5 py-2 text-[13px] font-medium text-ui-danger transition-colors hover:bg-ui-danger/10"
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
      <div
        className={`rounded-ui-lg border border-ui-border bg-ui-surface p-10 text-center shadow-ui-sm ${className}`}
      >
        <p className="text-[15px] text-ui-muted">Nenhum registro encontrado.</p>
      </div>
    );
  }

  return (
    <div
      className={`overflow-x-auto rounded-ui-lg border border-ui-border bg-ui-surface shadow-ui-sm ${className}`}
    >
      {/* Loading skeleton */}
      {loading && (
        <div className="p-5">
          <div className="flex gap-4">
            <div className="h-8 w-32 animate-pulse rounded-ui-sm bg-ui-surface-2" />
            <div className="h-8 w-48 animate-pulse rounded-ui-sm bg-ui-surface-2" />
            <div className="h-8 w-32 animate-pulse rounded-ui-sm bg-ui-surface-2" />
          </div>
          <div className="mt-3 flex gap-4">
            <div className="h-4 w-64 animate-pulse rounded-ui-sm bg-ui-surface-2" />
            <div className="h-4 w-full animate-pulse rounded-ui-sm bg-ui-surface-2" />
          </div>
        </div>
      )}

      {/* Tabela */}
      {!loading && data.length > 0 && (
        <table className="w-full border-collapse text-ui-text ui-table-zebra">
          <thead>
            <tr className="ui-table-head sticky top-0 z-10 border-b border-ui-border">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`${cellPadding} text-left text-[11px] font-bold uppercase tracking-wider text-ui-muted ${
                    col.numeric ? 'text-right' : ''
                  } ${
                    col.stickyRight
                      ? `sticky ${stickyRightPos} z-10 bg-ui-surface-2 border-l border-ui-border`
                      : ''
                  } ${col.className || ''}`}
                >
                  {col.label}
                </th>
              ))}
              {onRowClick && (
                <th className={`${cellPadding} w-8 sticky right-0 z-10 bg-ui-surface-2 border-l border-ui-border`} />
              )}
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
                  className={`ui-table-row-clickable border-b border-ui-border/50 transition-colors ${
                    isHovered ? 'bg-ui-surface-2' : ''
                  } ${onRowClick ? 'hover:bg-ui-primary/5 cursor-pointer' : ''}`}
                >
                  {columns.map((col) => {
                    const isNumeric = col.numeric || (col.key === 'valor' || col.key.includes('valor') || col.key.includes('Valor'));
                    return (
                      <td
                        key={col.key}
                        className={`${cellPadding} ${rowDensity} ${
                          isNumeric ? 'ui-table-cell-numeric font-mono' : ''
                        } ${
                          col.stickyRight
                            ? `sticky ${stickyRightPos} z-10 bg-ui-surface border-l border-ui-border`
                            : ''
                        } ${col.className || ''}`}
                      >
                        {col.render ? col.render(row) : String(row[col.key as keyof T])}
                      </td>
                    );
                  })}
                  {onRowClick && (
                    <td className={`${cellPadding} text-right sticky right-0 z-10 bg-ui-surface border-l border-ui-border`}>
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
