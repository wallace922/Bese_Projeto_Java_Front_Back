import { type PropsWithChildren } from 'react';

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

const variantClasses: Record<BadgeVariant, string> = {
  default: 'border border-ui-border bg-ui-surface-2 text-ui-muted',
  primary: 'border border-ui-primary/20 bg-ui-primary-soft text-ui-primary-soft-text',
  success: 'border border-ui-success/20 bg-ui-success-soft text-ui-success',
  warning: 'border border-ui-warning/20 bg-ui-warning-soft text-ui-warning',
  danger: 'border border-ui-danger/20 bg-ui-danger-soft text-ui-danger',
  info: 'border border-ui-info/20 bg-ui-info-soft text-ui-info',
};

/** Badge simples com texto sempre visível (não só cor). */
export function Badge({
  children,
  variant = 'default',
  className = '',
}: PropsWithChildren & { variant?: BadgeVariant; className?: string }) {
  return (
    <span
      className={`ui-badge-pill inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export default Badge;
