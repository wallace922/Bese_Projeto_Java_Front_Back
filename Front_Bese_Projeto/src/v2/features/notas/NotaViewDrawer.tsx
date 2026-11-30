import { Drawer } from '../../components/Drawer';
import { Badge } from '../../components/Badge';
import TaxItemsDisplayV2 from '../../components/TaxItemsDisplayV2';
import PaymentStatusBadgeV2 from './PaymentStatusBadgeV2';
import { formatCNPJ, formatCurrency, formatDate } from '../../../lib/utils';
import type { PaymentNoteDto, PaymentNoteItemDto, TaxDto } from '../../../types';

export interface NotaViewDrawerProps {
  isOpen: boolean;
  record: PaymentNoteDto | null;
  onClose: () => void;
  onEditar?: () => void;
}

/** Grupos de imposto: formato `taxes` tem precedência sobre `tax` (legado). */
function gruposDoItem(item: PaymentNoteItemDto): TaxDto[] {
  if (item.taxes && item.taxes.length > 0) return item.taxes;
  if (item.tax) return [item.tax];
  return [];
}

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <span className="block text-[11px] uppercase tracking-wider font-bold text-ui-muted">{label}</span>
      <span className="block text-sm text-ui-text">{children}</span>
    </div>
  );
}

/** Drawer de visualização de Nota de Pagamento (§8.4). */
export function NotaViewDrawer({ isOpen, record, onClose, onEditar }: NotaViewDrawerProps) {
  if (!record) return null;

  // items pode vir nulo do backend em registros antigos — trate como lista vazia
  const itens = record.items ?? [];
  const total = record.value ?? itens.reduce((sum, item) => sum + (item.value ?? 0), 0);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={`Nota de Pagamento nº ${record.numeroNp}`}
      size="xl"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-b border-ui-border pb-4">
        <Campo label="Nº NP"><span className="font-mono">{record.numeroNp}</span></Campo>
        <Campo label="Data de liquidação">{formatDate(record.dataLiquidacao)}</Campo>
        <Campo label="Valor total"><span className="font-mono font-bold">{formatCurrency(total)}</span></Campo>
        <Campo label="Empresa">
          {record.empresa?.nome ?? '—'}
          {record.empresa?.cnpj && (
            <span className="block text-xs text-ui-muted font-mono">{formatCNPJ(record.empresa.cnpj)}</span>
          )}
        </Campo>
        <Campo label="Documento de origem">{record.docOrigin || '—'}</Campo>
        <Campo label="Status">
          <span className="inline-flex items-center gap-2">
            <PaymentStatusBadgeV2 status={record.status} />
            {record.status === 'PAGA' && record.datePayment && (
              <span className="text-xs text-ui-muted">pago em {formatDate(record.datePayment)}</span>
            )}
          </span>
        </Campo>
      </div>

      <div className="mt-5 space-y-4">
        <h3 className="text-sm font-bold text-ui-text">
          Itens ({itens.length}) e tributação
        </h3>

        {itens.length === 0 && (
          <p className="text-sm text-ui-muted">Esta nota não possui itens.</p>
        )}

        {itens.map((item, itemIdx) => {
          const grupos = gruposDoItem(item);
          return (
            <div
              key={item.id ?? itemIdx}
              className="rounded-ui-md border border-ui-border bg-ui-surface p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-ui-text">{item.description || `Item ${itemIdx + 1}`}</span>
                <span className="font-mono font-bold text-ui-text">{formatCurrency(item.value)}</span>
              </div>

              {grupos.length === 0 && (
                <p className="text-xs text-ui-muted">Aguardando cálculo</p>
              )}

              {grupos.map((grupo, grupoIdx) => (
                <div key={grupo.id ?? grupoIdx} className="border-t border-ui-border pt-3 space-y-2">
                  {grupos.length > 1 && (
                    <span className="text-[11px] uppercase tracking-wider font-bold text-ui-muted">
                      Grupo {grupoIdx + 1}
                    </span>
                  )}

                  {grupo.tipo === 'OPTANTE' ? (
                    <Badge variant="success">OPTANTE</Badge>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ui-muted">
                      <span>Cód. EFD <strong className="font-mono text-ui-text">{grupo.codEfd ?? '—'}</strong></span>
                      {grupo.codigoReceita != null && (
                        <span>Receita <strong className="font-mono text-ui-text">{grupo.codigoReceita}</strong></span>
                      )}
                      {grupo.taxRuleDescription && (
                        <span className="text-ui-muted">{grupo.taxRuleDescription}</span>
                      )}
                    </div>
                  )}

                  <TaxItemsDisplayV2
                    items={grupo.calculatedItems ?? []}
                    taxStatus={grupo.taxStatus}
                    empresaBeneficiaria={item.empresaBeneficiaria}
                    compact
                  />
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end gap-2 mt-6">
        {onEditar && (
          <button
            type="button"
            onClick={onEditar}
            className="px-4 py-2 rounded-ui-md bg-ui-primary text-ui-on-primary hover:bg-ui-primary-hover focus-visible:ring-2 focus-visible:ring-ui-ring"
          >
            Editar nota
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-ui-md border border-ui-border text-ui-text hover:bg-ui-surface-2 focus-visible:ring-2 focus-visible:ring-ui-ring"
        >
          Fechar
        </button>
      </div>
    </Drawer>
  );
}

export default NotaViewDrawer;
