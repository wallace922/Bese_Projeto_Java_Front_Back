import { type ButtonHTMLAttributes, type ReactNode } from 'react';

/** Botão de ícone. aria-label é obrigatório para acessibilidade. */
export function IconButton({
  children,
  ariaLabel,
  className = '',
  variant = 'default',
  type = 'button',
  ...rest
}: {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
  variant?: 'default' | 'danger';
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'aria-label' | 'type'> & {
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
}) {
  const base = 'inline-flex items-center justify-center rounded-ui-md p-2 transition-colors focus-visible:ring-2 focus-visible:ring-ui-ring focus-visible:ring-offset-2';
  const variants: Record<string, string> = {
    default: 'text-ui-muted hover:text-ui-text hover:bg-ui-surface-2',
    danger: 'text-ui-danger hover:bg-ui-danger-soft',
  };

  return (
    <button
      type={type}
      aria-label={ariaLabel}
      className={`${base} ${variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export default IconButton;
