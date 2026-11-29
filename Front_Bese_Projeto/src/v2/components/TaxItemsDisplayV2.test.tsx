import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import TaxItemsDisplayV2 from './TaxItemsDisplayV2';

describe('TaxItemsDisplayV2', () => {
  it('exibe impostos, alíquota formatada e total retido', () => {
    render(
      <TaxItemsDisplayV2
        taxStatus="CALCULATED"
        items={[
          { taxType: 'IR', rate: 0.012, amount: 18 },
          { taxType: 'PIS_PASEP', rate: 0.0065, amount: 9.75 },
        ]}
      />
    );

    expect(screen.getByText('Impostos')).toBeInTheDocument();
    expect(screen.getByText('Calculado')).toBeInTheDocument();
    expect(screen.getByText('1.2%')).toBeInTheDocument();
    expect(screen.getByText('0.65%')).toBeInTheDocument();
    expect(screen.getByText('R$ 27,75')).toBeInTheDocument();
  });

  it('exibe beneficiário quando informado', () => {
    render(
      <TaxItemsDisplayV2
        items={[{ taxType: 'IR', rate: 0.01, amount: 1 }]}
        empresaBeneficiaria={{ nome: 'Beneficiária', cnpj: '11222333000145' }}
        compact
      />
    );

    expect(screen.getByText('Beneficiária')).toBeInTheDocument();
    expect(screen.getByText('11222333000145')).toBeInTheDocument();
  });

  it('exibe estado vazio sem impostos calculados', () => {
    render(<TaxItemsDisplayV2 items={[]} />);
    expect(screen.getByText('Sem impostos calculados')).toBeInTheDocument();
  });
});
