import { forwardRef } from 'react';

/** Input baseado em Field. Estados: erro, desabilitado, somente leitura. */
export const Input = forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> & {
    label?: string;
    hint?: string;
    error?: string;
    required?: boolean;
  }
>(({
  label,
  hint,
  error,
  required,
  className = '',
  disabled,
  readOnly,
  ...props
}, ref) => {
  return (
    <div className="mb-4">
      {label && (
        <label
          htmlFor={props.id}
          className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ui-muted"
        >
          {label}
          {required && <span className="text-ui-danger">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={props.id}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-describedby={[
          hint && `${props.id}-hint`,
          error && `${props.id}-error`,
        ]
          .filter(Boolean)
          .join(' ')
          .trim() || undefined}
        className={`w-full rounded-ui-md border bg-ui-surface px-3.5 py-2.5 text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40 disabled:bg-ui-surface-2 disabled:text-ui-muted ${
          error ? 'border-ui-danger' : 'border-ui-border'
        } ${className}`}
        {...props}
      />
      {hint && (
        <p id={`${props.id}-hint`} className="mt-1.5 text-[13px] text-ui-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${props.id}-error`} className="mt-1.5 text-[13px] text-ui-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
