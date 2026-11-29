import { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../../../lib/utils';
import type { TaxCalculatedItem } from '../../../types';

// PORTE 1:1 de src/components/TaxAdjustmentPanel.tsx (TaxAdjustmentPanel, round2 e
// hasDivergence). Somente JSX/classes trocadas; a lógica de arredondamento,
// divergência e ajuste manual permanece linha a linha.

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function hasDivergence(items: TaxCalculatedItem[]): boolean {
  if (!items || items.length === 0) return false;
  const sumOfParts = round2(
    items.filter(i => i.taxType !== 'DARF').reduce((s, i) => s + round2(i.amount), 0)
  );
  const darfItem = items.find(i => i.taxType === 'DARF');
  if (!darfItem) return false;
  return Math.abs(round2(darfItem.amount) - sumOfParts) >= 0.005;
}

export interface TaxAdjustmentPanelProps {
  /**
   * Lista ORIGINAL de impostos (calculada pelo backend).
   * Nunca passe de volta os itens editados aqui — isso causa loop.
   */
  items: TaxCalculatedItem[];
  /** Chamado APENAS quando o usuário altera algo (não no mount). */
  onChange: (items: TaxCalculatedItem[], manualAdjustment: boolean) => void;
  compact?: boolean;
}

export default function TaxAdjustmentPanelV2({
  items,
  onChange,
  compact = false,
}: TaxAdjustmentPanelProps) {
  const [manualMode, setManualMode] = useState(false);
  const [editedItems, setEditedItems] = useState<TaxCalculatedItem[]>(() =>
    items.map(i => ({ ...i }))
  );
  const prevItemsRef = useRef<string>('');

  useEffect(() => {
    const key = JSON.stringify(items);
    if (key === prevItemsRef.current) return;
    prevItemsRef.current = key;

    setEditedItems(items.map(i => ({ ...i })));
    setManualMode(false);

    if (hasDivergence(items)) {
      setManualMode(true);
      onChange(items.map(i => ({ ...i })), true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  if (!items || items.length === 0) return null;

  const partItems  = editedItems.filter(i => i.taxType !== 'DARF');
  const darfItem   = editedItems.find(i => i.taxType === 'DARF');
  const sumOfParts = round2(partItems.reduce((s, i) => s + round2(i.amount), 0));
  const darfTotal  = darfItem ? round2(darfItem.amount) : 0;
  const remaining  = round2(darfTotal - sumOfParts);
  const isBalanced = Math.abs(remaining) < 0.005;
  const divergence = hasDivergence(editedItems);

  function handleAmountChange(idx: number, raw: string) {
    const parsed = parseFloat(raw);
    if (isNaN(parsed) || parsed < 0) return;
    const next = editedItems.map((item, i) => i === idx ? { ...item, amount: parsed } : item);
    setEditedItems(next);
    onChange(next, true);
  }

  function enableManual() {
    setManualMode(true);
    onChange(editedItems, true);
  }

  function disableManual() {
    const restored = items.map(i => ({ ...i }));
    setEditedItems(restored);
    setManualMode(false);
    onChange(restored, false);
  }

  return (
    <div className="space-y-3">
      {!compact && (
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest text-ui-muted font-bold">
            Impostos calculados
          </span>
          {!manualMode ? (
            <button
              type="button"
              onClick={enableManual}
              className="text-[10px] uppercase tracking-widest text-ui-warning hover:text-ui-text transition-colors font-bold border border-ui-warning px-2 py-0.5 rounded"
            >
              ✏️ Ajuste Manual
            </button>
          ) : (
            <button
              type="button"
              onClick={disableManual}
              className="text-[10px] uppercase tracking-widest text-ui-muted hover:text-ui-text transition-colors font-bold border border-ui-border px-2 py-0.5 rounded"
            >
              ↩ Restaurar Automático
            </button>
          )}
        </div>
      )}

      {divergence && manualMode && (
        <div className="rounded-ui-md border border-ui-warning bg-ui-warning-soft px-4 py-3 flex gap-3 items-start">
          <span className="text-ui-warning text-base mt-0.5 shrink-0">⚠️</span>
          <div className="space-y-1">
            <p className="text-ui-warning font-bold text-xs">Divergência de arredondamento detectada</p>
            <p className="text-ui-muted text-xs leading-relaxed">
              A soma das partes{' '}
              <span className="text-ui-text font-mono">{formatCurrency(sumOfParts)}</span>
              {' '}difere do total DARF{' '}
              <span className="text-ui-text font-mono">{formatCurrency(darfTotal)}</span>.
              {' '}Ajuste os valores para que a soma corresponda ao total.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-ui-md border border-ui-border bg-ui-surface overflow-hidden">
        <div
          className={`grid gap-0 border-b border-ui-border px-3 py-1.5 bg-ui-surface-2 ${
            manualMode ? 'grid-cols-[6rem_5rem_1fr_1fr]' : 'grid-cols-[6rem_5rem_1fr]'
          }`}
        >
          <span className="text-xs uppercase tracking-widest text-ui-muted font-bold">Tipo</span>
          <span className="text-xs uppercase tracking-widest text-ui-muted font-bold text-right">Alíq.</span>
          <span className="text-xs uppercase tracking-widest text-ui-muted font-bold text-right">
            {manualMode ? 'Original' : 'Valor'}
          </span>
          {manualMode && (
            <span className="text-xs uppercase tracking-widest text-ui-warning font-bold text-right">Ajustado</span>
          )}
        </div>

        {editedItems.map((item, idx) => {
          const pct = (item.rate * 100).toFixed(4).replace(/\.?0+$/, '') + '%';
          const originalAmount = items[idx]?.amount ?? item.amount;
          const isDarf = item.taxType === 'DARF';

          return (
            <div
              key={idx}
              className={`grid gap-0 px-3 py-1.5 border-b border-ui-border last:border-0 items-center ${
                manualMode ? 'grid-cols-[6rem_5rem_1fr_1fr]' : 'grid-cols-[6rem_5rem_1fr]'
              } ${isDarf ? 'bg-ui-surface-2' : ''}`}
            >
              <span className="text-xs font-bold uppercase tracking-widest text-ui-warning font-mono">
                {item.taxType}
              </span>
              <span className="text-xs text-ui-muted text-right font-mono">{pct}</span>
              <span className="text-sm text-ui-muted font-mono text-right">
                {formatCurrency(originalAmount)}
              </span>
              {manualMode && (
                <div className="flex justify-end">
                  {isDarf ? (
                    <span className="text-sm text-ui-warning font-bold font-mono text-right">
                      {formatCurrency(item.amount)}
                    </span>
                  ) : (
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      aria-label={`Ajustar ${item.taxType}`}
                      key={`${idx}-${items[idx]?.amount}`}
                      defaultValue={item.amount}
                      onBlur={e => handleAmountChange(idx, e.target.value)}
                      onChange={e => handleAmountChange(idx, e.target.value)}
                      className="w-28 bg-ui-surface-2 border border-ui-warning text-ui-text font-mono text-sm rounded px-2 py-0.5 text-right focus-visible:ring-2 focus-visible:ring-ui-ring"
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}

        {manualMode ? (
          <div className="grid grid-cols-[6rem_5rem_1fr_1fr] gap-0 px-3 py-2 border-t border-ui-border bg-ui-surface-2">
            <span className="col-span-2 text-xs uppercase tracking-widest text-ui-muted font-bold">
              Soma das Partes
            </span>
            <span />
            <div className="flex flex-col items-end">
              <span className={`text-sm font-bold font-mono ${isBalanced ? 'text-ui-success' : 'text-ui-danger'}`}>
                {formatCurrency(sumOfParts)}
              </span>
              {!isBalanced && (
                <span className="text-[10px] text-ui-danger font-mono">
                  {remaining > 0 ? '+' : ''}{formatCurrency(Math.abs(remaining))} a corrigir
                </span>
              )}
              {isBalanced && (
                <span className="text-[10px] text-ui-success">✔ Balanceado</span>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-[6rem_5rem_1fr] gap-0 px-3 py-2 border-t border-ui-border bg-ui-surface-2">
            <span className="col-span-2 text-xs uppercase tracking-widest text-ui-muted font-bold">Total Retido</span>
            <span className="text-sm text-ui-warning font-bold font-mono text-right">
              {formatCurrency(editedItems.reduce((s, i) => s + i.amount, 0))}
            </span>
          </div>
        )}
      </div>

      {manualMode && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-ui-warning bg-ui-warning-soft text-ui-warning text-[10px] font-bold uppercase tracking-wider">
            🔧 Modo Ajuste Manual Ativo
          </span>
          {isBalanced && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-ui-success bg-ui-success-soft text-ui-success text-[10px] font-bold uppercase tracking-wider">
              ✔ Pronto para salvar
            </span>
          )}
        </div>
      )}
    </div>
  );
}
