import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EmpenhoDrawer from './EmpenhoDrawer';
import * as api from '../../../services/api';
import type { EmpenhoDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getAllEmpenho: vi.fn(),
  saveEmpenho: vi.fn(),
  updateEmpenho: vi.fn(),
}));

const empenhoMock: EmpenhoDto = {
  id: 1,
  numero: 45,
  ano: 2025,
  internalPlan: 'PLANO01',
  nature: 1,
  fontDeOrigin: undefined,
};

describe('EmpenhoDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cria novo empenho com sucesso', async () => {
    vi.mocked(api.saveEmpenho).mockResolvedValue({
      data: empenhoMock,
      status: 201,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <EmpenhoDrawer
            isOpen={true}
            mode="novo"
            record={null}
            onClose={vi.fn()}
            onSuccess={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    // Preenche campos
    fireEvent.change(screen.getAllByLabelText(/número/i)[0], { target: { value: '45' } });
    fireEvent.change(screen.getAllByLabelText(/ano/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/plano interno/i)[0], { target: { value: 'PLANO01' } });
    fireEvent.change(screen.getAllByLabelText(/natureza/i)[0], { target: { value: '1' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar empenho/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.saveEmpenho)).toHaveBeenCalledWith(
        expect.objectContaining({
          numero: 45,
          ano: 2025,
          internalPlan: 'PLANO01',
          nature: 1,
        })
      );
    });
  });

  it('exibe erro quando número é inválido', async () => {
    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <EmpenhoDrawer
            isOpen={true}
            mode="novo"
            record={null}
            onClose={vi.fn()}
            onSuccess={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    act(() => {
      fireEvent.click(screen.getByText(/criar empenho/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/número do empenho deve ser maior que zero/i)).not.toBeNull();
    });
  });

  it('envia fonte de origem como texto (ex.: "100.01")', async () => {
    vi.mocked(api.saveEmpenho).mockResolvedValue({
      data: { ...empenhoMock, fontDeOrigin: '100.01' },
      status: 201,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <EmpenhoDrawer isOpen={true} mode="novo" record={null} onClose={vi.fn()} onSuccess={vi.fn()} />
        </MemoryRouter>
      );
    });

    fireEvent.change(screen.getAllByLabelText(/número/i)[0], { target: { value: '45' } });
    fireEvent.change(screen.getAllByLabelText(/ano/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/plano interno/i)[0], { target: { value: 'PLANO01' } });
    fireEvent.change(screen.getAllByLabelText(/natureza/i)[0], { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText(/fonte de origem/i), { target: { value: '100.01' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar empenho/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.saveEmpenho)).toHaveBeenCalledWith(
        expect.objectContaining({ fontDeOrigin: '100.01' })
      );
    });
  });

  it('bloqueia fonte de origem com mais de 11 caracteres', async () => {
    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <EmpenhoDrawer isOpen={true} mode="novo" record={null} onClose={vi.fn()} onSuccess={vi.fn()} />
        </MemoryRouter>
      );
    });

    fireEvent.change(screen.getAllByLabelText(/número/i)[0], { target: { value: '45' } });
    fireEvent.change(screen.getAllByLabelText(/ano/i)[0], { target: { value: '2025' } });
    fireEvent.change(screen.getAllByLabelText(/plano interno/i)[0], { target: { value: 'PLANO01' } });
    fireEvent.change(screen.getAllByLabelText(/natureza/i)[0], { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText(/fonte de origem/i), { target: { value: '123456789012' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar empenho/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/fonte de origem deve ter no máximo 11 caracteres/i)).not.toBeNull();
    });
    expect(api.saveEmpenho).not.toHaveBeenCalled();
  });

  it('permite salvar só com Número e Ano (Plano Interno, Natureza e Fonte de Origem opcionais)', async () => {
    vi.mocked(api.saveEmpenho).mockResolvedValue({
      data: { ...empenhoMock, internalPlan: undefined, nature: undefined, fontDeOrigin: undefined },
      status: 201,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <EmpenhoDrawer isOpen={true} mode="novo" record={null} onClose={vi.fn()} onSuccess={vi.fn()} />
        </MemoryRouter>
      );
    });

    fireEvent.change(screen.getAllByLabelText(/número/i)[0], { target: { value: '45' } });
    fireEvent.change(screen.getAllByLabelText(/ano/i)[0], { target: { value: '2025' } });
    // deixa Plano Interno, Natureza e Fonte de Origem vazios

    act(() => {
      fireEvent.click(screen.getByText(/criar empenho/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.saveEmpenho)).toHaveBeenCalledWith(
        expect.objectContaining({
          numero: 45,
          ano: 2025,
          internalPlan: undefined,
          nature: undefined,
          fontDeOrigin: undefined,
        })
      );
    });
  });

  it('edita empenho existente', async () => {
    vi.mocked(api.updateEmpenho).mockResolvedValue({
      data: { ...empenhoMock, internalPlan: 'PLANO02' },
      status: 200,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/empenhos']}>
          <EmpenhoDrawer
            isOpen={true}
            mode="editar"
            record={empenhoMock}
            onClose={vi.fn()}
            onSuccess={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    fireEvent.change(screen.getByLabelText(/plano interno/i), { target: { value: 'PLANO02' } });

    act(() => {
      fireEvent.click(screen.getByText(/salvar alterações/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.updateEmpenho)).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, internalPlan: 'PLANO02' })
      );
    });
  });
});
