import { type ReactNode } from 'react';

/** Cabeçalho de página: título, descrição, ações à direita. */
export function PageHeader({
  title,
  description,
  actions,
  className = '',
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mb-6 flex flex-col gap-3 border-b border-ui-border pb-4 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="min-w-0">
        <h1 className="text-balance text-[22px] font-bold leading-tight tracking-tight text-ui-text">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-ui-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export default PageHeader;
