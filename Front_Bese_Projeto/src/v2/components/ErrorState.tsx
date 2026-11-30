/** Estado de erro: mensagem e ação de retry opcional. */
export function ErrorState({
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
      <h2 className="text-xl font-bold tracking-tight text-ui-danger">{title}</h2>
      {hint && <p className="mt-2 text-sm text-ui-muted">{hint}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 px-4 py-2 rounded-ui-md bg-ui-danger-solid text-ui-on-danger hover:bg-ui-danger-hover transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default ErrorState;
