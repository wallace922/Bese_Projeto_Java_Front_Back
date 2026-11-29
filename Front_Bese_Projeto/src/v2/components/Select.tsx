import { forwardRef } from 'react';

/** Select baseado em Input. */
export const Select = forwardRef<
  HTMLSelectElement,
  Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> & {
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
  ...props
}, ref) => {
  return (
    <div className="mb-4">
      {label && (
        <label
          htmlFor={props.id}
          className="flex items-center gap-1 mb-1 text-[10px] uppercase tracking-widest font-bold text-ui-muted"
        >
          {label}
          {required && <span className="text-ui-danger">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={props.id}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={[
          hint && `${props.id}-hint`,
          error && `${props.id}-error`,
        ]
          .filter(Boolean)
          .join(' ')
          .trim() || undefined}
        className={`w-full px-3 py-2 rounded-lg border text-ui-text bg-ui-surface focus-visible:ring-2 focus-visible:ring-ui-ring focus-visible:ring-offset-0 disabled:bg-ui-surface-2 disabled:text-ui-muted transition-colors ${
          error ? 'border-ui-danger' : 'border-ui-border'
        } ${className}`}
        {...props}
      />
      {hint && (
        <p id={`${props.id}-hint`} className="mt-1 text-xs text-ui-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${props.id}-error`} className="mt-1 text-xs text-ui-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});

Select.displayName = 'Select';

export default Select;
