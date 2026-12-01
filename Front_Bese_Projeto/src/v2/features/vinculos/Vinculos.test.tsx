import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Vinculos from './Vinculos';
import * as api from '../../../services/api';
import type { PaymentNoteEmpenhoBasicDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getAllPaymentEmpenhos: vi.fn(),
  updatePaymentEmpenho: vi.fn(),
  deletePaymentEmpenho: vi.fn(),
  findNpByNumeroEAno: vi.fn(),
  findEmpenhoByNumeroEAno: vi.fn(),
  findFinancialPlanningByNumber: vi.fn(),
}));

// Mock do ToastContext para evitar conflito com MemoryRouter nos testes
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

describe('Vinculos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza lista de vínculos', async () => {
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: {
        content: [vinculoMock],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/vinculos']}>
        <Vinculos />
      </MemoryRouter>
    );

    await waitFor(() => {
      // NP agora aparece com o ano (extraído da data de liquidação)
      expect(screen.getByText(/NP nº 100\/2025/)).not.toBeNull();
    });
    expect(screen.getByText('15/01/2025')).not.toBeNull();
    expect(screen.getByText('Empresa Teste')).not.toBeNull();
    expect(screen.getByText('10/2025')).not.toBeNull();
    // Natureza da despesa aparece como coluna na linha do vínculo
    expect(screen.getByText('Natureza')).not.toBeNull();
    expect(screen.getByText('1', { selector: 'td' })).not.toBeNull();
  });

  it('clicar na linha abre o drawer de visualização com todos os dados do vínculo', async () => {
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: {
        content: [vinculoMock],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/vinculos']}>
        <Vinculos />
      </MemoryRouter>
    );

    const btnVer = await screen.findByRole('button', { name: /ver vínculo/i });
    act(() => {
      fireEvent.click(btnVer);
    });

    await waitFor(() => {
      expect(screen.getByText('Visualizar Vínculo')).not.toBeNull();
    });
    // Todos os dados do vínculo aparecem no modo "ver"
    // (NP, empresa, data e empeho também estão na linha da tabela → getAllByText)
    expect(screen.getAllByText(/nº 100\/2025/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Empresa Teste').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('15/01/2025').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('DOC')).not.toBeNull();
    expect(screen.getByText('Natureza da despesa')).not.toBeNull();
    expect(screen.getByText('PLANO01')).not.toBeNull();
    expect(screen.getAllByText('10/2025').length).toBeGreaterThanOrEqual(2);
    // Rodapé de visualização tem "Editar", não o botão de salvar
    expect(screen.getByRole('button', { name: 'Editar' })).not.toBeNull();
    expect(screen.queryByText(/criar vínculo/i)).toBeNull();
  });

  it('coluna AÇÕES renderiza botões com ícone visível (svg com tamanho)', async () => {
    // Regressão: os <svg> de ação não tinham classe de tamanho e a célula
    // parecia vazia no navegador. O botão precisa existir e o svg ter .ui-icon.
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: {
        content: [vinculoMock],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/vinculos']}>
        <Vinculos />
      </MemoryRouter>
    );

    const editar = await screen.findByRole('button', { name: /editar vínculo/i });
    const excluir = screen.getByRole('button', { name: /excluir vínculo/i });

    // Cada botão deve conter um svg com a classe de tamanho definida no CSS
    expect(editar.querySelector('svg.ui-icon')).not.toBeNull();
    expect(excluir.querySelector('svg.ui-icon')).not.toBeNull();

    // A célula sticky de ações deve estar na última coluna da linha
    const celulaAcoes = editar.closest('td');
    expect(celulaAcoes?.className).toContain('sticky');
  });

  it('exibe EmptyState quando não há vínculos', async () => {
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: {
        content: [],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 0,
        totalPages: 0,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/vinculos']}>
        <Vinculos />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/nenhum vínculo encontrado/i)).not.toBeNull();
    });
  });

  it('abre drawer ao clicar em + Novo Vínculo', async () => {
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: {
        content: [],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 0,
        totalPages: 0,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    render(
      <MemoryRouter initialEntries={['/vinculos']}>
        <Vinculos />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/^\+ Novo Vínculo$/)).not.toBeNull();
    });

    act(() => {
      fireEvent.click(screen.getAllByText(/^\+ Novo Vínculo$/)[0]);
    });

    await waitFor(() => {
      expect(screen.getByText('Novo Vínculo')).not.toBeNull();
    });
  });
});
