import { useState, forwardRef } from 'react';
import { parseBRCurrency } from '../../lib/utils';

/** Input monetário no formato BR.
 * D-11: aviso não bloqueante quando o valor tem ponto sem vírgula e 3 dígitos após o ponto (ex.: "1.500" é lido como 1,50).
 * Expõe string e número.
 */
export const CurrencyInput = forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'> & {
    label?: string;
    hint?: string;
    error?: string;
    required?: boolean;
    value?: string;
    onValueChange?: (value: { raw: string; number: number | null; warning?: string | null }) => void;
  }
>(({
  label,
  hint,
  error,
  required,
  value = '',
  onValueChange,
  className = '',
  disabled,
  readOnly,
  ...props
}, ref) => {
  const [warning, setWarning] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const number = parseBRCurrency(raw);

    // D-11: aviso não bloqueante para "1.500" (ponto sem vírgula, 3 dígitos após o ponto)
    let warningMsg: string | null = null;
    if (raw.includes('.') && !raw.includes(',') && /\.\d{3}$/.test(raw)) {
      warningMsg = 'Valor com ponto sem vírgula será lido como decimal (ex.: 1.500 → 1,50).';
    }
    setWarning(warningMsg);

    onValueChange?.({ raw, number: Number.isNaN(number) ? null : number, warning: warningMsg });
  };

  return (
    <div className="mb-4">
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
        aria-invalid={error ? true : undefined}
        value={value}
        onChange={handleChange}
        className={`w-full rounded-ui-md border bg-ui-surface px-3.5 py-2.5 text-[15px] text-ui-text transition-colors placeholder:text-ui-muted/70 hover:border-ui-border-strong focus-visible:border-ui-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-ring/40 disabled:bg-ui-surface-2 disabled:text-ui-muted ${
          error ? 'border-ui-danger' : 'border-ui-border'
        } ${className}`}
        {...props}
      />
      {warning && !error && (
        <p id={`${props.id}-warning`} className="mt-1.5 text-[13px] text-ui-warning" role="alert">
          {warning}
        </p>
      )}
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

CurrencyInput.displayName = 'CurrencyInput';

export default CurrencyInput;
