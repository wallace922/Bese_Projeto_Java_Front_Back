import { type PropsWithChildren } from 'react';

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-ui-surface-2 text-ui-text',
  primary: 'bg-ui-primary text-ui-on-primary',
  success: 'bg-ui-success text-ui-on-primary',
  warning: 'bg-ui-warning text-ui-on-primary',
  danger: 'bg-ui-danger text-ui-on-primary',
  info: 'bg-ui-info text-ui-on-primary',
};

/** Badge simples com texto sempre visível (não só cor). */
export function Badge({
  children,
  variant = 'default',
  className = '',
}: PropsWithChildren & { variant?: BadgeVariant; className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] uppercase tracking-widest font-bold ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export default Badge;
