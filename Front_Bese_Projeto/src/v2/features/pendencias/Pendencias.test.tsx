import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Pendencias from './Pendencias';
import * as api from '../../../services/api';
import type { PaymentNoteEmpenhoBasicDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getPaymentEmpenhoSemPlanejamento: vi.fn(),
  updatePaymentEmpenho: vi.fn(),
  findEmpenhoByNumeroEAno: vi.fn(),
  findFinancialPlanningByNumber: vi.fn(),
}));

// Mock do ToastProvider para evitar conflito com MemoryRouter nos testes
vi.mock('../../../contexts/ToastContext', () => ({
  useToast: () => ({
    toasts: [],
    push: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    dismiss: vi.fn(),
  }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const vinculoMock: PaymentNoteEmpenhoBasicDto = {
  id: 1,
  paymentNoteBasicDto: {
    numeroNp: 100,
    dataLiquidacao: '15/01/2025',
    empresa: { cnpj: '11222333000145', nome: 'Empresa Teste' },
    docOrigin: 'DOC',
    status: 'A_PAGAR',
    items: [],
  },
  empenhoDto: {
    numero: 10,
    ano: 2025,
    internalPlan: 'PLANO01',
    nature: 1,
  },
  financialPlanningBasicDto: null,
  value: 1500.00,
};

describe('Pendencias', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza lista de vínculos sem planejamento', async () => {
    vi.mocked(api.getPaymentEmpenhoSemPlanejamento).mockResolvedValue({
      data: {
        content: [vinculoMock],
        pageNumber: 0,
        pageSize: 20,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/v2/pendencias']}>
        <Pendencias />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('100')).not.toBeNull();
    });
    expect(screen.getByText('15/01/2025')).not.toBeNull();
    expect(screen.getByText('Empresa Teste')).not.toBeNull();
    expect(screen.getByText('10/2025')).not.toBeNull();
  });

  it('exibe EmptyState quando não há pendências', async () => {
    vi.mocked(api.getPaymentEmpenhoSemPlanejamento).mockResolvedValue({
      data: {
        content: [],
        pageNumber: 0,
        pageSize: 20,
        totalElements: 0,
        totalPages: 0,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/v2/pendencias']}>
        <Pendencias />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/todos os vínculos possuem pf associado/i)).not.toBeNull();
    });
  });

  it('abre drawer de associar PF ao clicar em uma linha', async () => {
    vi.mocked(api.getPaymentEmpenhoSemPlanejamento).mockResolvedValue({
      data: {
        content: [vinculoMock],
        pageNumber: 0,
        pageSize: 20,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/v2/pendencias']}>
        <Pendencias />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('100')).not.toBeNull();
    });

    act(() => {
      fireEvent.click(screen.getByText('Associar PF'));
    });

    expect(screen.getByText(/associar planejamento financeiro/i)).not.toBeNull();
  });
});
