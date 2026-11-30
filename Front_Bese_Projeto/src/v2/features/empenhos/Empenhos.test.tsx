import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Empenhos from './Empenhos';
import * as api from '../../../services/api';
import type { EmpenhoDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getAllEmpenho: vi.fn(),
  saveEmpenho: vi.fn(),
  updateEmpenho: vi.fn(),
  findEmpenhoByNumeroEAno: vi.fn(),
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

const empenhoMock: EmpenhoDto = {
  id: 1,
  numero: 45,
  ano: 2025,
  internalPlan: 'PLANO01',
  nature: 1,
  fontDeOrigin: undefined,
};

describe('Empenhos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza lista de empenhos', async () => {
    vi.mocked(api.getAllEmpenho).mockResolvedValue({
      data: {
        content: [empenhoMock],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <Empenhos />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText('45')).not.toBeNull();
      expect(screen.getByText('2025')).not.toBeNull();
    });
    expect(screen.getByText('PLANO01')).not.toBeNull();
    expect(screen.getByText('1')).not.toBeNull();
  });

  it('exibe EmptyState quando não há empenhos', async () => {
    vi.mocked(api.getAllEmpenho).mockResolvedValue({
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

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <Empenhos />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/nenhum empenho encontrado/i)).not.toBeNull();
    });
  });

  it('abre drawer ao clicar em + Novo', async () => {
    vi.mocked(api.getAllEmpenho).mockResolvedValue({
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

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <Empenhos />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /^\+ Novo Empenho$/ })
      ).not.toBeNull();
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /^\+ Novo Empenho$/ }));
    });

    expect(screen.getAllByText(/novo empenho/i).length).toBeGreaterThan(0);
  });

  it('não quebra com campos nulos (registros antigos do banco)', async () => {
    // nature/ano/numero podem ser NULL no banco (colunas anuláveis) —
    // a tela deve renderizar '—' em vez de lançar "reading 'toString'".
    const emphasisNulo = {
      id: 99,
      numero: null,
      ano: null,
      internalPlan: null,
      nature: null,
      fontDeOrigin: null,
    } as unknown as EmpenhoDto;

    vi.mocked(api.getAllEmpenho).mockResolvedValue({
      data: {
        content: [emphasisNulo],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 1,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <Empenhos />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    });

    // Filtro também não pode quebrar com campo nulo
    const filtro = screen.getByPlaceholderText(/filtrar nesta página/i);
    fireEvent.change(filtro, { target: { value: '45' } });
    await waitFor(() => {
      expect(screen.getByText(/nenhum empenho encontrado/i)).not.toBeNull();
    });
  });
});
