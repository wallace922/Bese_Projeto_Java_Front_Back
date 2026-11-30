/** Estado vazio: ícone opcional, mensagem e ação. */
export function EmptyState({
  title,
  hint,
  actionLabel,
  onAction,
  className = '',
}: {
  title: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 text-center ${className}`}>
      <h2 className="text-xl font-bold tracking-tight text-ui-text">{title}</h2>
      {hint && <p className="mt-2 max-w-md text-[15px] text-ui-muted">{hint}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 rounded-ui-md bg-ui-primary px-4 py-2.5 text-[15px] font-semibold text-ui-on-primary shadow-ui-sm transition-colors hover:bg-ui-primary-hover"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
