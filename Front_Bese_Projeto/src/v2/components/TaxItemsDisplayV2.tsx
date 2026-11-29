import type { EmpresaDto, TaxCalculatedItem, TaxStatus } from '../../types';
import { formatCurrency } from '../../lib/utils';

// PORTE 1:1 de src/components/TaxItemsDisplay.tsx (somente JSX/classes trocadas).
// A lógica de cálculo do percentual e do total permanece linha a linha.

const STATUS_CONFIG: Record<TaxStatus, { label: string; className: string }> = {
  CALCULATED: { label: 'Calculado', className: 'text-ui-success bg-ui-success-soft border-ui-success' },
  PENDING: { label: 'Pendente', className: 'text-ui-warning bg-ui-warning-soft border-ui-warning' },
  EXEMPT: { label: 'Isento', className: 'text-ui-muted bg-ui-surface-2 border-ui-border' },
};

function TaxStatusBadge({ status }: { status: TaxStatus }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs uppercase tracking-wider font-bold ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

interface TaxItemsDisplayV2Props {
  items: TaxCalculatedItem[];
  taxStatus?: TaxStatus;
  /** Empresa beneficiária do imposto retido neste item. Se informado, é exibido em destaque. */
  empresaBeneficiaria?: EmpresaDto | null;
  /** Se true, renderiza em modo compacto (sem título) */
  compact?: boolean;
}

/** Exibe a lista dinâmica de impostos calculados retornada pelo backend. */
export default function TaxItemsDisplayV2({
  items,
  taxStatus,
  empresaBeneficiaria,
  compact = false,
}: TaxItemsDisplayV2Props) {
  if (!items || items.length === 0) {
    return <span className="text-ui-muted text-sm italic">Sem impostos calculados</span>;
  }

  const total = items.reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="space-y-1">
      {!compact && (
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs uppercase tracking-widest text-ui-muted font-bold">Impostos</span>
          {taxStatus && <TaxStatusBadge status={taxStatus} />}
        </div>
      )}

      {empresaBeneficiaria && (
        <div className="flex items-center gap-2 mb-1 px-1">
          <span className="text-xs text-ui-muted">Beneficiário:</span>
          <span className="text-xs font-semibold text-ui-link">{empresaBeneficiaria.nome}</span>
          <span className="text-xs text-ui-muted font-mono">{empresaBeneficiaria.cnpj}</span>
        </div>
      )}

      <div className="rounded-ui-md border border-ui-border bg-ui-bg overflow-hidden">
        <div className="grid grid-cols-[6rem_5rem_1fr] gap-0 border-b border-ui-border px-3 py-1.5 bg-ui-surface-2">
          <span className="text-xs uppercase tracking-widest text-ui-muted font-bold">Tipo</span>
          <span className="text-xs uppercase tracking-widest text-ui-muted font-bold text-right">Alíq.</span>
          <span className="text-xs uppercase tracking-widest text-ui-muted font-bold text-right">Valor</span>
        </div>

        {items.map((item, idx) => {
          const pct = (item.rate * 100).toFixed(4).replace(/\.?0+$/, '') + '%';
          return (
            <div
              key={idx}
              className="grid grid-cols-[6rem_5rem_1fr] gap-0 px-3 py-1.5 border-b border-ui-border/50 last:border-0"
            >
              <span className="text-xs font-bold uppercase tracking-widest text-ui-warning font-mono">
                {item.taxType}
              </span>
              <span className="text-xs text-ui-muted text-right font-mono">{pct}</span>
              <span className="text-sm text-ui-text font-mono font-bold text-right">
                {formatCurrency(item.amount)}
              </span>
            </div>
          );
        })}

        <div className="grid grid-cols-[6rem_5rem_1fr] gap-0 px-3 py-2 border-t border-ui-border bg-ui-surface-2">
          <span className="col-span-2 text-xs uppercase tracking-widest text-ui-muted font-bold">Total Retido</span>
          <span className="text-sm text-ui-warning font-bold font-mono text-right">{formatCurrency(total)}</span>
        </div>
      </div>
    </div>
  );
}
