import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as api from '../../../services/api';
import type { PaymentNoteDto } from '../../../types';
import Notas from './Notas';

vi.mock('../../../services/api', () => ({
  getAllNp: vi.fn(),
  findNpByNumeroEAno: vi.fn(),
}));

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

const nota: PaymentNoteDto = {
  id: 1,
  numeroNp: 100,
  dataLiquidacao: '15/01/2025',
  empresa: { nome: 'Empresa Teste', cnpj: '11222333000145' },
  docOrigin: 'DOC',
  value: 1500,
  status: 'PAGA',
  datePayment: '20/01/2025',
  items: [
    {
      id: 1,
      description: 'Serviço consultoria',
      value: 1500,
      taxes: [
        {
          tipo: 'NAO_OPTANTE',
          codEfd: 1708,
          codigoReceita: 1234,
          taxStatus: 'CALCULATED',
          calculatedItems: [{ taxType: 'IR', rate: 0.012, amount: 18 }],
        },
      ],
    },
  ],
};

function renderPage(entry = '/v2/notas') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <div className="ui-v2">
        <Notas />
      </div>
    </MemoryRouter>
  );
}

describe('Notas (lista e visualização)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getAllNp).mockResolvedValue({
      data: {
        content: [nota],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('lista notas com valor, status, data de pagamento e nº de itens', async () => {
    await act(async () => {
      renderPage();
    });

    expect(await screen.findByText('Empresa Teste')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText('R$ 1.500,00')).toBeInTheDocument();
    expect(screen.getByText('Paga')).toBeInTheDocument();
    expect(screen.getByText('pago em 20/01/2025')).toBeInTheDocument();
    expect(screen.getByText('1 item(s)')).toBeInTheDocument();
  });

  it('abre o drawer de visualização pela busca exata Nº + Ano', async () => {
    vi.mocked(api.findNpByNumeroEAno).mockResolvedValue({
      data: nota,
      status: 200,
      errorMessage: null,
    });
    await act(async () => {
      renderPage();
    });
    await screen.findByText('Empresa Teste');

    fireEvent.change(screen.getByLabelText('Nº NP'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('Ano'), { target: { value: '2025' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^buscar$/i }));
    });

    expect(api.findNpByNumeroEAno).toHaveBeenCalledWith(100, 2025);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Nota de Pagamento nº 100');
    expect(screen.getByText('Serviço consultoria')).toBeInTheDocument();
    expect(screen.getByText('Cód. EFD')).toBeInTheDocument();
    expect(screen.getByText('IR')).toBeInTheDocument();
  });

  it('abre o drawer via deep link ?abrir=nº-ano', async () => {
    vi.mocked(api.findNpByNumeroEAno).mockResolvedValue({
      data: nota,
      status: 200,
      errorMessage: null,
    });

    await act(async () => {
      renderPage('/v2/notas?abrir=100-2025');
    });

    await waitFor(() => {
      expect(api.findNpByNumeroEAno).toHaveBeenCalledWith(100, 2025);
      expect(screen.getByRole('dialog')).toHaveTextContent('Nota de Pagamento nº 100');
    });
  });
});
