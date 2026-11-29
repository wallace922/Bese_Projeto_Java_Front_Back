import { type ReactNode } from 'react';

/** Botão de ícone. aria-label é obrigatório para acessibilidade. */
export function IconButton({
  children,
  ariaLabel,
  className = '',
  variant = 'default',
}: {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
  variant?: 'default' | 'danger';
}) {
  const base = 'inline-flex items-center justify-center rounded-ui-md p-2 transition-colors focus-visible:ring-2 focus-visible:ring-ui-ring focus-visible:ring-offset-2';
  const variants: Record<string, string> = {
    default: 'text-ui-muted hover:text-ui-text hover:bg-ui-surface-2',
    danger: 'text-ui-danger hover:bg-ui-danger-soft',
  };

  return (
    <button
      aria-label={ariaLabel}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export default IconButton;
