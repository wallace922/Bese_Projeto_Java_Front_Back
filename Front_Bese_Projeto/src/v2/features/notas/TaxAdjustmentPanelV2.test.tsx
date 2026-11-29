import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import TaxAdjustmentPanelV2, { hasDivergence, round2 } from './TaxAdjustmentPanelV2';
import type { TaxCalculatedItem } from '../../../types';

describe('TaxAdjustmentPanelV2 (porte 1:1)', () => {
  it('arredonda com duas casas e detecta divergência de 1 centavo', () => {
    expect(round2(1.006)).toBe(1.01);
    expect(hasDivergence([])).toBe(false);
    expect(hasDivergence([
      { taxType: 'IR', rate: 0.01, amount: 10 },
      { taxType: 'DARF', rate: 0, amount: 10 },
    ])).toBe(false);
    expect(hasDivergence([
      { taxType: 'IR', rate: 0.01, amount: 10.01 },
      { taxType: 'DARF', rate: 0, amount: 10 },
    ])).toBe(true);
  });

  it('ativa ajuste manual, mostra divergência e permite balancear', async () => {
    const onChange = vi.fn();
    const items: TaxCalculatedItem[] = [
      { taxType: 'IR', rate: 0.01, amount: 10.01 },
      { taxType: 'DARF', rate: 0, amount: 10 },
    ];

    render(<TaxAdjustmentPanelV2 items={items} onChange={onChange} />);

    // Comportamento 1:1 da v1: divergência nos dados do backend já ativa o modo manual.
    expect(onChange).toHaveBeenCalledWith(items, true);
    expect(screen.getByText('Divergência de arredondamento detectada')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /restaurar automático/i })).toBeInTheDocument();

    const input = screen.getByLabelText('Ajustar IR');
    await act(async () => {
      fireEvent.change(input, { target: { value: '10' } });
    });

    expect(onChange).toHaveBeenLastCalledWith(
      [
        { taxType: 'IR', rate: 0.01, amount: 10 },
        { taxType: 'DARF', rate: 0, amount: 10 },
      ],
      true
    );
    expect(screen.getByText('✔ Balanceado')).toBeInTheDocument();
    expect(screen.getByText('✔ Pronto para salvar')).toBeInTheDocument();
  });
});
