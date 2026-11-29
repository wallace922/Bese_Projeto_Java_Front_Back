import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EmpresaDrawer from './EmpresaDrawer';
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

describe('EmpresaDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cria nova empresa com sucesso', async () => {
    vi.mocked(api.saveEmpresa).mockResolvedValue({
      data: empresaMock,
      status: 201,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empresas']}>
          <EmpresaDrawer
            isOpen={true}
            mode="novo"
            record={null}
            onClose={vi.fn()}
            onSuccess={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    // Preenche CNPJ (primeiro textbox)
    const cnpjInput = screen.getAllByRole('textbox')[0];
    fireEvent.change(cnpjInput, { target: { value: '11.222.333/0001-45' } });

    // Preenche nome (segundo textbox)
    const nomeInput = screen.getAllByRole('textbox')[1];
    fireEvent.change(nomeInput, { target: { value: 'Nova Empresa' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar empresa/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.saveEmpresa)).toHaveBeenCalledWith(
        expect.objectContaining({ cnpj: '11222333000145', nome: 'Nova Empresa' })
      );
    });
  });

  it('exibe erro quando CNPJ tem menos de 14 dígitos', async () => {
    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empresas']}>
          <EmpresaDrawer
            isOpen={true}
            mode="novo"
            record={null}
            onClose={vi.fn()}
            onSuccess={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    const cnpjInput = screen.getAllByRole('textbox')[0];
    fireEvent.change(cnpjInput, { target: { value: '11.222.333' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar empresa/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/cnpj deve ter 14 dígitos/i)).not.toBeNull();
    });
  });

  it('exibe erro quando nome está vazio (após CNPJ válido)', async () => {
    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empresas']}>
          <EmpresaDrawer
            isOpen={true}
            mode="novo"
            record={null}
            onClose={vi.fn()}
            onSuccess={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    // Primeiro preenche CNPJ válido para passar na primeira validação
    const cnpjInput = screen.getAllByRole('textbox')[0];
    fireEvent.change(cnpjInput, { target: { value: '11.222.333/0001-45' } });

    // Nome fica vazio
    act(() => {
      fireEvent.click(screen.getByText(/criar empresa/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/nome é obrigatório/i)).not.toBeNull();
    });
  });

  it('edita empresa existente', async () => {
    vi.mocked(api.updateEmpresa).mockResolvedValue({
      data: { ...empresaMock, nome: 'Nome Alterado' },
      status: 200,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empresas']}>
          <EmpresaDrawer
            isOpen={true}
            mode="editar"
            record={empresaMock}
            onClose={vi.fn()}
            onSuccess={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    const nomeInput = screen.getAllByRole('textbox')[1];
    fireEvent.change(nomeInput, { target: { value: 'Nome Alterado' } });

    act(() => {
      fireEvent.click(screen.getByText(/salvar alterações/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.updateEmpresa)).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, nome: 'Nome Alterado', cnpj: '11222333000145' })
      );
    });
  });
});
