import { forwardRef } from 'react';
import { applyDateMask } from '../../lib/utils';
import { formatCNPJ } from '../../lib/utils';

export type MaskType = 'cnpj' | 'date';

/** Input com máscara: cnpj (XX.XXX.XXX/XXXX-XX) ou date (DD/MM/YYYY). */
export const MaskedInput = forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> & {
    label?: string;
    hint?: string;
    error?: string;
    required?: boolean;
    mask: MaskType;
    value?: string;
    onValueChange?: (value: string) => void;
  }
>(({
  label,
  hint,
  error,
  required,
  mask,
  value = '',
  onValueChange,
  className = '',
  disabled,
  readOnly,
  ...props
}, ref) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    let formatted: string;

    if (mask === 'cnpj') {
      formatted = formatCNPJ(raw);
    } else {
      formatted = applyDateMask(raw);
    }

    onValueChange?.(formatted);
  };

  return (
    <div className="mb-3">
      {label && (
        <label
          htmlFor={props.id}
          className="flex items-center gap-1 mb-1 text-[11px] uppercase tracking-wider font-bold text-ui-muted"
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
        maxLength={mask === 'cnpj' ? 18 : 10}
        aria-invalid={error ? true : undefined}
        value={value}
        onChange={handleChange}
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

MaskedInput.displayName = 'MaskedInput';

export default MaskedInput;
