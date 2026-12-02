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
    <MemoryRouter initialEntries={['/vinculos']}>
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
    fontDeOrigin: '100.01',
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
    // Payload no formato do PaymentNoteEmpenhoBasicDto do back-end
    // (paymentNoteBasicDto/empenhoDto/financialPlanningBasicDto/value —
    //  NÃO paymentNote/empenho/financialPlanning, que o back-end não entende)
    const payload = vi.mocked(api.savePaymentEmpenho).mock.calls[0][0] as any;
    expect(payload).toHaveProperty('paymentNoteBasicDto.numeroNp', 100);
    expect(payload).toHaveProperty('empenhoDto.numero', 10);
    expect(payload).toHaveProperty('empenhoDto.ano', 2025);
    expect(payload).toHaveProperty('financialPlanningBasicDto', null);
    expect(payload).toHaveProperty('value', 1500);
    expect(payload).not.toHaveProperty('paymentNote');
    expect(payload).not.toHaveProperty('empenho');
    expect(payload).not.toHaveProperty('financialPlanning');
  });

  it('mostra o erro e NÃO fecha quando o back-end recusa o vínculo (result sem data)', async () => {
    vi.mocked(api.findNpByNumeroEAno).mockResolvedValue({
      data: { id: 1, numeroNp: 100, dataLiquidacao: '15/01/2025', docOrigin: 'DOC', status: 'PAGA', empresa: { cnpj: '11222333000145', nome: 'Empresa' }, value: 1500 },
      status: 200,
      errorMessage: null,
    } as any);
    vi.mocked(api.findEmpenhoByNumeroEAno).mockResolvedValue({
      data: { id: 1, numero: 10, ano: 2025, internalPlan: 'PLANO01', nature: 1, fontDeOrigin: null },
      status: 200,
      errorMessage: null,
    } as any);
    // Back-end recusa (ex.: 400) → ApiResult sem data
    vi.mocked(api.savePaymentEmpenho).mockResolvedValue({
      data: null,
      status: 400,
      errorMessage: 'Já existe vínculo desta NP com este Empenho.',
    } as any);
    const onSuccess = vi.fn();
    const onClose = vi.fn();

    await act(async () => {
      renderWithProviders(
        <VinculoDrawer
          isOpen={true}
          mode="novo"
          record={null}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      );
    });

    fireEvent.change(screen.getAllByLabelText(/número np/i)[0], { target: { value: '100' } });
    fireEvent.change(screen.getAllByLabelText(/ano np/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/número empenho/i)[0], { target: { value: '10' } });
    fireEvent.change(screen.getAllByLabelText(/ano empenho/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/valor/i)[0], { target: { value: '1500.00' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar vínculo/i));
    });

    expect(await screen.findByText(/já existe vínculo desta np/i)).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('não oferece mais cadastro rápido de empeho dentro do vínculo', async () => {
    // Se o empeho mudar depois de vinculado, o usuário exclui e cria outro vínculo.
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
    expect(screen.queryByRole('button', { name: /cadastrar empeho rápido/i })).toBeNull();
    expect(screen.queryByText(/cadastrar empeho/i)).toBeNull();
  });

  it('modo "ver" exibe todos os dados do vínculo (NP, vínculo, empeho, natureza)', async () => {
    const onEditar = vi.fn();
    await act(async () => {
      renderWithProviders(
        <VinculoDrawer
          isOpen={true}
          mode="ver"
          record={vinculoMock}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
          onEditar={onEditar}
        />
      );
    });

    expect(screen.getByText('Visualizar Vínculo')).not.toBeNull();
    expect(screen.getByText(/nº 100\/2025/)).not.toBeNull();
    expect(screen.getByText('15/01/2025')).not.toBeNull();
    expect(screen.getByText('Empresa Teste')).not.toBeNull();
    expect(screen.getByText('DOC')).not.toBeNull();
    expect(screen.getByText('A_PAGAR')).not.toBeNull();
    expect(screen.getAllByText('R$ 1.500,00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('10/2025')).not.toBeNull();
    expect(screen.getByText('PLANO01')).not.toBeNull();
    expect(screen.getByText('Natureza da despesa')).not.toBeNull();
    expect(screen.getByText('100.01')).not.toBeNull();
    // Sem formulário de salvamento no modo ver
    expect(screen.queryByText(/criar vínculo/i)).toBeNull();
    expect(screen.queryByText(/salvar alterações/i)).toBeNull();

    // Botão Editar chama onEditar
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    });
    expect(onEditar).toHaveBeenCalledTimes(1);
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
