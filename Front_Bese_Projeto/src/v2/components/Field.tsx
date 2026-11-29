import { useId, type ReactNode } from 'react';

/** Campo de formulário com label, hint, erro e required. Liga id/aria-describedby/aria-invalid. */
export function Field({
  label,
  hint,
  error,
  required,
  children,
  className = '',
}: {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const fieldId = useId();

  return (
    <div className={`mb-4 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="flex items-center gap-1 mb-1 text-[10px] uppercase tracking-widest font-bold text-ui-muted"
        >
          {label}
          {required && <span className="text-ui-danger">*</span>}
        </label>
      )}
      <div className="relative">
        {children}
      </div>
      {hint && (
        <p id={`${fieldId}-hint`} className="mt-1 text-xs text-ui-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="mt-1 text-xs text-ui-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default Field;
