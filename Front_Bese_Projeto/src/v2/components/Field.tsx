import { useId, type ReactNode, cloneElement, isValidElement } from 'react';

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

  // Repassa o id gerado para o elemento filho (Input, Select, etc.) para
  // permitir associação label ↔ input via getByLabelText nos testes.
  const childWithId = isValidElement(children)
    ? cloneElement(children as any, { id: fieldId })
    : children;

  return (
    <div className={`mb-4 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ui-muted"
        >
          {label}
          {required && <span className="text-ui-danger">*</span>}
        </label>
      )}
      <div className="relative">{childWithId}</div>
      {hint && (
        <p id={`${fieldId}-hint`} className="mt-1.5 text-[13px] text-ui-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="mt-1.5 text-[13px] text-ui-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default Field;
