import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PlanejamentoDrawer from './PlanejamentoDrawer';
import * as api from '../../../services/api';
import type { FinancialPlanningDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  getAllFinancialPlanning: vi.fn(),
  saveFinancialPlanning: vi.fn(),
  updateFinancialPlanning: vi.fn(),
}));

const planejamentoMock: FinancialPlanningDto = {
  id: 1,
  numero: 123,
  data: '2025-01-15',
  vinculation: 1,
  origin: 2,
};

describe('PlanejamentoDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cria novo planejamento com sucesso', async () => {
    vi.mocked(api.saveFinancialPlanning).mockResolvedValue({
      data: planejamentoMock,
      status: 201,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/planejamentos']}>
          <PlanejamentoDrawer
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
    fireEvent.change(screen.getAllByLabelText(/número/i)[0], { target: { value: '123' } });
    fireEvent.change(screen.getAllByLabelText(/data/i)[0], { target: { value: '2025-01-15' } });
    fireEvent.change(screen.getAllByLabelText(/vinculação/i)[0], { target: { value: '1' } });
    fireEvent.change(screen.getAllByLabelText(/origem/i)[0], { target: { value: '2' } });

    act(() => {
      fireEvent.click(screen.getByText(/criar planejamento/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.saveFinancialPlanning)).toHaveBeenCalledWith(
        expect.objectContaining({
          numero: 123,
          data: '2025-01-15',
          vinculation: 1,
          origin: 2,
        })
      );
    });
  });

  it('exibe erro quando número é inválido', async () => {
    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/planejamentos']}>
          <PlanejamentoDrawer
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
      fireEvent.click(screen.getByText(/criar planejamento/i));
    });

    await waitFor(() => {
      expect(screen.getByText(/número do planejamento deve ser maior que zero/i)).not.toBeNull();
    });
  });

  it('edita planejamento existente', async () => {
    vi.mocked(api.updateFinancialPlanning).mockResolvedValue({
      data: { ...planejamentoMock, origem: 5 },
      status: 200,
      errorMessage: null,
    } as any);

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/v2/planejamentos']}>
          <PlanejamentoDrawer
            isOpen={true}
            mode="editar"
            record={planejamentoMock}
            onClose={vi.fn()}
            onSuccess={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    fireEvent.change(screen.getAllByLabelText(/origem/i)[0], { target: { value: '5' } });

    act(() => {
      fireEvent.click(screen.getByText(/salvar alterações/i));
    });

    await waitFor(() => {
      expect(vi.mocked(api.updateFinancialPlanning)).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, origin: 5 })
      );
    });
  });
});
