import { type PropsWithChildren, useCallback } from 'react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

const variantClasses: Record<AlertVariant, { bg: string; text: string; border: string }> = {
  info: { bg: 'bg-ui-info-soft', text: 'text-ui-info', border: 'border-ui-info' },
  success: { bg: 'bg-ui-success-soft', text: 'text-ui-success', border: 'border-ui-success' },
  warning: { bg: 'bg-ui-warning-soft', text: 'text-ui-warning', border: 'border-ui-warning' },
  danger: { bg: 'bg-ui-danger-soft', text: 'text-ui-danger', border: 'border-ui-danger' },
};

/** Alerta acessível com role="alert". */
export function Alert({
  children,
  variant = 'info',
  className = '',
  onClose,
}: PropsWithChildren & {
  variant?: AlertVariant;
  className?: string;
  onClose?: () => void;
}) {
  const v = variantClasses[variant];

  const handleClose = useCallback(() => {
    onClose?.();
  }, [onClose]);

  return (
    <div
      role="alert"
      className={`rounded-ui-lg border border-ui-border bg-ui-surface p-4 text-[15px] flex items-start gap-3 ${v.bg} ${v.border} ${className}`}
    >
      {children}
      {onClose && (
        <button
          onClick={handleClose}
          className={`ml-auto mt-0.5 rounded-md p-1.5 text-ui-muted hover:text-ui-text focus-visible:ring-2 focus-visible:ring-ui-ring transition-colors`}
          aria-label="Fechar alerta"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export default Alert;
