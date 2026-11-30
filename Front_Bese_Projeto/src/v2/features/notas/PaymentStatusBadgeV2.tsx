import type { PaymentNoteDto } from '../../../types';

// PORTE 1:1 de src/components/StatusBadge.tsx (somente JSX/classes trocadas).

const styles: Record<PaymentNoteDto['status'], string> = {
  CANCELADA: 'bg-ui-danger-soft text-ui-danger border-ui-danger',
  PAGA: 'bg-ui-success-soft text-ui-success border-ui-success',
  A_PAGAR: 'bg-ui-warning-soft text-ui-warning border-ui-warning',
};

const labels: Record<PaymentNoteDto['status'], string> = {
  CANCELADA: 'Cancelada',
  PAGA: 'Paga',
  A_PAGAR: 'A Pagar',
};

/** Badge de status da nota, com texto sempre visível.
 * Tolerante a status nulo (coluna anulável no banco em registros antigos). */
export function PaymentStatusBadgeV2({ status }: { status: PaymentNoteDto['status'] | null | undefined }) {
  if (!status || !styles[status]) {
    return (
      <span className="inline-block px-2 py-0.5 rounded border border-ui-border bg-ui-surface-2 text-ui-muted text-xs font-bold uppercase tracking-wider">
        —
      </span>
    );
  }
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded border text-xs font-bold uppercase tracking-wider ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export default PaymentStatusBadgeV2;
