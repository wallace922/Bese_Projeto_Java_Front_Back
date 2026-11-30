import type { TaxRuleItemDto } from '../../../types';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { IconButton } from '../../components/IconButton';

interface TaxRuleItemEditorV2Props {
  items: TaxRuleItemDto[];
  onChange: (items: TaxRuleItemDto[]) => void;
}

/**
 * Editor dinâmico de itens (impostos) de uma TaxRule — porte 1:1 de
 * src/components/TaxRuleItemEditor.tsx (v1): mesma lógica de % → decimal,
 * mesma validação. Somente JSX/classes trocadas para os tokens ui-*.
 */
export default function TaxRuleItemEditorV2({ items, onChange }: TaxRuleItemEditorV2Props) {
  function handleTypeChange(idx: number, value: string) {
    onChange(items.map((item, i) => (i === idx ? { ...item, taxType: value.toUpperCase() } : item)));
  }

  function handleRateChange(idx: number, value: string) {
    // Usuário digita em % (ex: 15); armazenamos como decimal (0.15) para a API
    const pct = parseFloat(value);
    onChange(
      items.map((item, i) => (i === idx ? { ...item, rate: isNaN(pct) ? 0 : parseFloat((pct / 100).toFixed(8)) } : item))
    );
  }

  function handleAdd() {
    onChange([...items, { taxType: '', rate: 0 }]);
  }

  function handleRemove(idx: number) {
    onChange(items.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_1fr_auto] gap-2 px-1">
        <span className="text-[11px] uppercase tracking-wider text-ui-muted font-semibold">Tipo</span>
        <span className="text-[11px] uppercase tracking-wider text-ui-muted font-semibold">Alíquota (%)</span>
        <span />
      </div>

      {items.length === 0 && (
        <p className="text-ui-muted text-xs italic px-1">Nenhum imposto adicionado.</p>
      )}

      {items.map((item, idx) => (
        <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
          <Input
            aria-label={`Tipo do imposto ${idx + 1}`}
            placeholder="IR, CSLL, COFINS..."
            value={item.taxType}
            onChange={(e) => handleTypeChange(idx, e.target.value)}
            className="mb-0"
          />
          <Input
            aria-label={`Alíquota (%) do imposto ${idx + 1}`}
            type="number"
            step="0.01"
            min="0"
            max="100"
            placeholder="15.00"
            // Exibe em % (rate decimal → × 100)
            value={item.rate === 0 ? '' : String(parseFloat((item.rate * 100).toFixed(6)))}
            onChange={(e) => handleRateChange(idx, e.target.value)}
            className="mb-0"
          />
          <IconButton
            ariaLabel={`Remover imposto ${item.taxType || idx + 1}`}
            variant="danger"
            onClick={() => handleRemove(idx)}
            className="mb-0 p-1.5"
          >
            ×
          </IconButton>
        </div>
      ))}

      <Button variant="ghost" size="sm" onClick={handleAdd}>
        + Adicionar Imposto
      </Button>

      {items.length > 0 && (
        <div className="mt-1 rounded-ui-md border border-ui-border bg-ui-surface-2 px-3 py-2 space-y-0.5">
          <p className="text-[11px] uppercase tracking-wider text-ui-muted font-semibold mb-1">Preview</p>
          {items.map((item, idx) => {
            const pct = item.rate > 0 ? parseFloat((item.rate * 100).toFixed(6)) + '%' : '—';
            return (
              <div key={idx} className="flex justify-between text-xs text-ui-text">
                <span>{item.taxType || '—'}</span>
                <span className="font-mono">{pct}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
