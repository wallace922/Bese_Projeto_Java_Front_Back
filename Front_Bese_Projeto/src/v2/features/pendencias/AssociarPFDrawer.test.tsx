import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../../../contexts/ToastContext';
import AssociarPFDrawer from './AssociarPFDrawer';
import * as api from '../../../services/api';
import type { PaymentNoteEmpenhoBasicDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getPaymentEmpenhoSemPlanejamento: vi.fn(),
  updatePaymentEmpenho: vi.fn(),
  findEmpenhoByNumeroEAno: vi.fn(),
  findFinancialPlanningByNumber: vi.fn(),
}));

function renderWithProviders(component: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={['/v2/pendencias']}>
      <ToastProvider>
        {component}
      </ToastProvider>
    </MemoryRouter>
  );
}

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

describe('AssociarPFDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('associa PF com sucesso quando tudo é encontrado', async () => {
    vi.mocked(api.findEmpenhoByNumeroEAno).mockResolvedValue({
      data: { id: 1, numeroNp: 100, dataLiquidacao: '15/01/2025', docOrigin: 'DOC', status: 'PAGA', empresa: { cnpj: '11222333000145', nome: 'Empresa', razaoSocial: 'Empresa' }, value: 1500 },
      status: 200,
      errorMessage: null,
    } as any);
    vi.mocked(api.findFinancialPlanningByNumber).mockResolvedValue({
      data: { id: 5, numero: 200, ano: 2025, data: '2025-01-15', vinculation: 1, origin: 2 },
      status: 200,
      errorMessage: null,
    } as any);
    vi.mocked(api.updatePaymentEmpenho).mockResolvedValue({
      data: vinculoMock,
      status: 200,
      errorMessage: null,
    } as any);

    await act(async () => {
      renderWithProviders(
        <AssociarPFDrawer
          isOpen={true}
          record={vinculoMock}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );
    });

    // Preenche campos
    fireEvent.change(screen.getAllByLabelText(/número do pf/i)[0], { target: { value: '200' } });
    fireEvent.change(screen.getAllByLabelText(/ano do pf/i)[0], { target: { value: '2025' } });

    act(() => {
      fireEvent.click(screen.getByText(/associar pf/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.updatePaymentEmpenho)).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          paymentNote: { numeroNp: 100, dataLiquidacao: '15/01/2025' },
          empenho: { numero: 10, ano: 2025 },
          financialPlanning: { numero: 200, data: '2025-01-15' },
          value: 1500.00,
        })
      );
    });
  });

  it('exibe erro quando PF não é encontrado', async () => {
    vi.mocked(api.findEmpenhoByNumeroEAno).mockResolvedValue({
      data: { id: 1, numeroNp: 100 },
      status: 200,
      errorMessage: null,
    } as any);
    vi.mocked(api.findFinancialPlanningByNumber).mockResolvedValue({
      data: null,
      status: 404,
      errorMessage: 'Registro não encontrado.',
    } as any);

    await act(async () => {
      renderWithProviders(
        <AssociarPFDrawer
          isOpen={true}
          record={vinculoMock}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );
    });

    fireEvent.change(screen.getAllByLabelText(/número do pf/i)[0], { target: { value: '999' } });
    fireEvent.change(screen.getAllByLabelText(/ano do pf/i)[0], { target: { value: '2025' } });

    act(() => {
      fireEvent.click(screen.getByText(/associar pf/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/não foram encontrados/i)).not.toBeNull();
    });
  });

  it('exibe erro quando número do PF é inválido', async () => {
    await act(async () => {
      renderWithProviders(
        <AssociarPFDrawer
          isOpen={true}
          record={vinculoMock}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );
    });

    act(() => {
      fireEvent.click(screen.getByText(/associar pf/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/número do pf é obrigatório/i)).not.toBeNull();
    });
  });
});
