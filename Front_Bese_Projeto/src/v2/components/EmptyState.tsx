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
      <h2 className="text-lg font-bold text-ui-text">{title}</h2>
      {hint && <p className="mt-2 text-sm text-ui-muted">{hint}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 px-4 py-2 rounded-lg bg-ui-primary text-ui-on-primary hover:bg-ui-primary-hover transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
