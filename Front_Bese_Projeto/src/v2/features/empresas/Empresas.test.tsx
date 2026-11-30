import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Empresas from './Empresas';
import * as api from '../../../services/api';
import type { EmpresaDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getAllEmpresa: vi.fn(),
  saveEmpresa: vi.fn(),
  updateEmpresa: vi.fn(),
  findEmpresaByCnpj: vi.fn(),
}));

const empresaMock: EmpresaDto = {
  id: 1,
  cnpj: '11222333000145',
  nome: 'Empresa Teste LTDA',
};

describe('Empresas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza lista de empresas com CNPJ formatado', async () => {
    vi.mocked(api.getAllEmpresa).mockResolvedValue({
      data: {
        content: [empresaMock],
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
        <MemoryRouter initialEntries={['/v2/empresas']}>
          <Empresas />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText('11.222.333/0001-45')).not.toBeNull();
    });
    expect(screen.getByText('Empresa Teste LTDA')).not.toBeNull();
  });

  it('exibe EmptyState quando não há empresas', async () => {
    vi.mocked(api.getAllEmpresa).mockResolvedValue({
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
        <MemoryRouter initialEntries={['/v2/empresas']}>
          <Empresas />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/nenhuma empresa encontrada/i)).not.toBeNull();
    });
  });

  it('abre drawer ao clicar em + Novo', async () => {
    vi.mocked(api.getAllEmpresa).mockResolvedValue({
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
        <MemoryRouter initialEntries={['/v2/empresas']}>
          <Empresas />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/^\+ Novo$/)).not.toBeNull();
    });

    act(() => {
      fireEvent.click(screen.getByText(/^\+ Novo$/));
    });

    expect(screen.getAllByText(/nova empresa/i).length).toBeGreaterThan(0);
  });

  it('filtra empresas por nome na página', async () => {
    vi.mocked(api.getAllEmpresa).mockResolvedValue({
      data: {
        content: [
          { ...empresaMock, nome: 'Empresa Alfa' },
          { ...empresaMock, id: 2, cnpj: '22333444000156', nome: 'Empresa Beta' },
        ],
        pageNumber: 0,
        pageSize: 50,
        totalElements: 2,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empresas']}>
          <Empresas />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Empresa Alfa')).not.toBeNull();
      expect(screen.getByText('Empresa Beta')).not.toBeNull();
    });

    const input = screen.getByPlaceholderText(/filtrar nesta página/i);
    fireEvent.change(input, { target: { value: 'Alfa' } });

    await waitFor(() => {
      expect(screen.getByText('Empresa Alfa')).not.toBeNull();
      expect(screen.queryByText('Empresa Beta')).toBeNull();
    });
  });
});
