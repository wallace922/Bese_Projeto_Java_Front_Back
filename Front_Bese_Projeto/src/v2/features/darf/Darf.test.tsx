import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Darf from './Darf';
import * as api from '../../../services/api';
import type { PaymentNoteVinculacaoDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getPaymentEmpenhoByMesAno: vi.fn(),
}));

const npDto: PaymentNoteVinculacaoDto = {
  id: 1,
  numeroNp: 100,
  dataLiquidacao: '15/01/2025',
  docOrigin: 'DOC',
  status: 'PAGA',
  empresa: { cnpj: '11222333000145', nome: 'Empresa Teste' },
  value: 1000,
  vinculation: 1,
  items: [
    {
      id: 1,
      description: 'Item 1',
      value: 500,
      tax: {
        tipo: 'NAO_OPTANTE',
        codEfd: 1708,
        codigoReceita: 1,
        calculatedItems: [
          { taxType: 'IR', rate: 0, amount: 10 },
          { taxType: 'CSLL', rate: 0, amount: 5 },
          { taxType: 'COFINS', rate: 0, amount: 3 },
          { taxType: 'PIS_PASEP', rate: 0, amount: 2 },
        ],
      },
      empresaBeneficiaria: { cnpj: '11222333000145', nome: 'Empresa Teste' },
    },
  ],
};

describe('Darf', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza formulário de filtros quando não há pesquisa', () => {
    render(
      <MemoryRouter initialEntries={['/v2/relatorios/darf']}>
        <Darf />
      </MemoryRouter>
    );

    expect(screen.getByRole('combobox')).not.toBeNull();
    expect(screen.getByRole('spinbutton')).not.toBeNull();
    expect(screen.getByRole('button', { name: /gerar relatório/i })).not.toBeNull();
  });

  it('renderiza lista de grupos DARF quando há resultados', async () => {
    vi.mocked(api.getPaymentEmpenhoByMesAno).mockResolvedValue({
      data: {
        content: [npDto],
        pageNumber: 0,
        pageSize: 200,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/v2/relatorios/darf']}>
        <Darf />
      </MemoryRouter>
    );

    // Preenche filtros
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '2025' } });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /gerar relatório/i }));
    });

    // Aguarda renderização - verifica que não há erro na tela
    await waitFor(() => {
      expect(screen.queryByText(/erro/i)).toBeNull();
    });
  });

  it('exibe a coluna "Base Cálc." por linha, no subtotal e no total (como a v1)', async () => {
    vi.mocked(api.getPaymentEmpenhoByMesAno).mockResolvedValue({
      data: {
        content: [npDto], // NP value 1000 (bruto), item value 500 (base de cálculo)
        pageNumber: 0,
        pageSize: 200,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/v2/relatorios/darf']}>
        <Darf />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '2025' } });
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /gerar relatório/i }));
    });

    // Cabeçalho da coluna de base de cálculo (igual ao da v1)
    await waitFor(() => {
      expect(screen.getByText(/base cálc\./i)).not.toBeNull();
    });
    // Painel resumo traz o total da base de cálculo (R$ 500,00 do item)
    expect(screen.getByText(/base de cálculo/i)).not.toBeNull();
    // Linha da NP, subtotal da empresa e total geral exibem a base R$ 500,00
    await waitFor(() => {
      expect(screen.getAllByText('R$ 500,00').length).toBeGreaterThanOrEqual(3);
    });
    // Valor bruto da NP (R$ 1.000,00) continua distinto da base
    expect(screen.getAllByText('R$ 1.000,00').length).toBeGreaterThanOrEqual(1);
  });

  it('exibe EmptyState quando não há resultados', async () => {
    vi.mocked(api.getPaymentEmpenhoByMesAno).mockResolvedValue({
      data: {
        content: [],
        pageNumber: 0,
        pageSize: 200,
        totalElements: 0,
        totalPages: 0,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/v2/relatorios/darf']}>
        <Darf />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '2025' } });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /gerar relatório/i }));
    });

    await waitFor(() => {
      expect(screen.getByText(/nenhum vínculo encontrado/i)).not.toBeNull();
    });
  });

  it('exibe banner D-10 quando totalElements > content.length', async () => {
    vi.mocked(api.getPaymentEmpenhoByMesAno).mockResolvedValue({
      data: {
        content: [npDto],
        pageNumber: 0,
        pageSize: 200,
        totalElements: 250,
        totalPages: 2,
        isLast: false,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/v2/relatorios/darf']}>
        <Darf />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '2025' } });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /gerar relatório/i }));
    });

    await waitFor(() => {
      expect(screen.getByText(/o relatório está incompleto/i)).not.toBeNull();
    });
  });
});
