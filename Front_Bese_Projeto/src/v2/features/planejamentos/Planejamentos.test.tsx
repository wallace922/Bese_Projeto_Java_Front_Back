import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Planejamentos from './Planejamentos';
import * as api from '../../../services/api';
import type { FinancialPlanningDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getAllFinancialPlanning: vi.fn(),
  saveFinancialPlanning: vi.fn(),
  updateFinancialPlanning: vi.fn(),
  findFinancialPlanningByNumber: vi.fn(),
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

const planejamentoMock: FinancialPlanningDto = {
  id: 1,
  numero: 123,
  data: '2025-01-15',
  vinculation: 1,
  origin: 2,
};

describe('Planejamentos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza lista de planejamentos', async () => {
    vi.mocked(api.getAllFinancialPlanning).mockResolvedValue({
      data: {
        content: [planejamentoMock],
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
        <MemoryRouter initialEntries={['/v2/planejamentos']}>
          <Planejamentos />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText('123')).not.toBeNull();
      expect(screen.getByText('2025-01-15')).not.toBeNull();
    });
    expect(screen.getByText('1')).not.toBeNull();
    expect(screen.getByText('2')).not.toBeNull();
  });

  it('exibe EmptyState quando não há planejamentos', async () => {
    vi.mocked(api.getAllFinancialPlanning).mockResolvedValue({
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
        <MemoryRouter initialEntries={['/v2/planejamentos']}>
          <Planejamentos />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/nenhum planejamento encontrado/i)).not.toBeNull();
    });
  });

  it('abre drawer ao clicar em + Novo', async () => {
    vi.mocked(api.getAllFinancialPlanning).mockResolvedValue({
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
        <MemoryRouter initialEntries={['/v2/planejamentos']}>
          <Planejamentos />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /^\+ Novo Planejamento$/ })
      ).not.toBeNull();
    });

    act(() => {
      fireEvent.click(
        screen.getByRole('button', { name: /^\+ Novo Planejamento$/ })
      );
    });

    expect(screen.getAllByText(/novo planejamento/i).length).toBeGreaterThan(0);
  });
});
