import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../../../contexts/ToastContext';
import VinculoDrawer from './VinculoDrawer';
import * as api from '../../../services/api';
import type { PaymentNoteEmpenhoBasicDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getAllPaymentEmpenhos: vi.fn(),
  updatePaymentEmpenho: vi.fn(),
  savePaymentEmpenho: vi.fn(),
  findNpByNumeroEAno: vi.fn(),
  findEmpenhoByNumeroEAno: vi.fn(),
  findFinancialPlanningByNumber: vi.fn(),
  saveEmpenho: vi.fn(),
}));

function renderWithProviders(component: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={['/v2/vinculos']}>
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
    value: 1500,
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

describe('VinculoDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cria novo vínculo com sucesso', async () => {
    vi.mocked(api.findNpByNumeroEAno).mockResolvedValue({
      data: { id: 1, numeroNp: 100, dataLiquidacao: '15/01/2025', docOrigin: 'DOC', status: 'PAGA', empresa: { cnpj: '11222333000145', nome: 'Empresa', razaoSocial: 'Empresa' }, value: 1500 },
      status: 200,
      errorMessage: null,
    } as any);
    vi.mocked(api.findEmpenhoByNumeroEAno).mockResolvedValue({
      data: { id: 1, numero: 10, ano: 2025, internalPlan: 'PLANO01', nature: 1, fontDeOrigin: null },
      status: 200,
      errorMessage: null,
    } as any);
    vi.mocked(api.savePaymentEmpenho).mockResolvedValue({
      data: vinculoMock,
      status: 201,
      errorMessage: null,
    } as any);

    await act(async () => {
      renderWithProviders(
        <VinculoDrawer
          isOpen={true}
          mode="novo"
          record={null}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );
    });

    // Preenche campos
    fireEvent.change(screen.getAllByLabelText(/número np/i)[0], { target: { value: '100' } });
    fireEvent.change(screen.getAllByLabelText(/ano np/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/número empenho/i)[0], { target: { value: '10' } });
    fireEvent.change(screen.getAllByLabelText(/ano empenho/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/valor/i)[0], { target: { value: '1500.00' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar vínculo/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.savePaymentEmpenho)).toHaveBeenCalledTimes(1);
    });
  });

  it('pré-preenche Nº/Ano da NP e cria empenho rápido sem sair do vínculo', async () => {
    vi.mocked(api.saveEmpenho).mockResolvedValue({
      data: { numero: 42, ano: 2025 } as any,
      status: 201,
      errorMessage: null,
    });

    await act(async () => {
      renderWithProviders(
        <VinculoDrawer
          isOpen={true}
          mode="novo"
          record={null}
          prefill={{ numeroNp: 100, anoNp: 2025 }}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );
    });

    expect(screen.getAllByLabelText(/número np/i)[0]).toHaveValue(100);
    expect(screen.getAllByLabelText(/ano np/i)[0]).toHaveValue(2025);

    fireEvent.click(screen.getByRole('button', { name: /cadastrar empenho rápido/i }));
    await act(async () => {
      fireEvent.change(document.getElementById('quick-empenho-numero')!, { target: { value: '42' } });
      fireEvent.change(document.getElementById('quick-empenho-ano')!, { target: { value: '2025' } });
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cadastrar empenho' }));
    });

    await waitFor(() => {
      expect(api.saveEmpenho).toHaveBeenCalledWith(expect.objectContaining({ numero: 42, ano: 2025 }));
    });
    expect(screen.getAllByLabelText(/número empenho/i)[0]).toHaveValue(42);
    expect(screen.getAllByLabelText(/ano empenho/i)[0]).toHaveValue(2025);
  });

  it('exibe erro quando NP não é encontrada', async () => {
    vi.mocked(api.findNpByNumeroEAno).mockResolvedValue({
      data: null,
      status: 404,
      errorMessage: 'Registro não encontrado.',
    } as any);

    await act(async () => {
      renderWithProviders(
        <VinculoDrawer
          isOpen={true}
          mode="novo"
          record={null}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );
    });

    fireEvent.change(screen.getAllByLabelText(/número np/i)[0], { target: { value: '999' } });
    fireEvent.change(screen.getAllByLabelText(/ano np/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/número empenho/i)[0], { target: { value: '10' } });
    fireEvent.change(screen.getAllByLabelText(/ano empenho/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/valor/i)[0], { target: { value: '1500.00' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar vínculo/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/não foram encontrados/i)).not.toBeNull();
    });
  });

  it('exibe erro quando campos obrigatórios estão vazios', async () => {
    await act(async () => {
      renderWithProviders(
        <VinculoDrawer
          isOpen={true}
          mode="novo"
          record={null}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );
    });

    act(() => {
      fireEvent.click(screen.getByText(/criar vínculo/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/número da np é obrigatório/i)).not.toBeNull();
    });
  });
});
