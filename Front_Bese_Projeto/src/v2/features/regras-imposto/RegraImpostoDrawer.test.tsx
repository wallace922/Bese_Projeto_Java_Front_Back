import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RegraImpostoDrawer from './RegraImpostoDrawer';
import * as api from '../../../services/api';
import type { TaxRuleDto } from '../../../types';

vi.mock('../../../services/api', () => ({
  createTaxRuleVersion: vi.fn(),
  updateTaxRule: vi.fn(),
  getOpcoesReceitaPorEfd: vi.fn(),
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

const regraMock: TaxRuleDto = {
  id: 7,
  codEfd: 1708,
  codigoReceita: 1234,
  description: 'IRPJ retido na fonte',
  dataInicioVigencia: '01/01/2025',
  dataFimVigencia: null,
  items: [
    { taxType: 'IR', rate: 0.015 },
    { taxType: 'CSLL', rate: 0.01 },
  ],
};

function renderDrawer(mode: 'novo' | 'editar', record: TaxRuleDto | null = null) {
  const onSuccess = vi.fn();
  const onClose = vi.fn();
  render(
    <MemoryRouter>
      <RegraImpostoDrawer
        isOpen
        mode={mode}
        record={record}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </MemoryRouter>
  );
  return { onSuccess, onClose };
}

describe('RegraImpostoDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getOpcoesReceitaPorEfd).mockResolvedValue({
      data: [{ codigoReceita: 1234, description: 'IRPJ' }],
      status: 200,
      errorMessage: null,
    } as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('modo editar: pré-preenche impostos e envia items alterados no PUT (não zera)', async () => {
    vi.mocked(api.updateTaxRule).mockResolvedValue({
      data: regraMock,
      status: 200,
      errorMessage: null,
    } as any);

    const { onSuccess } = renderDrawer('editar', regraMock);

    // Itens pré-preenchidos: alíquota exibida em % (0.015 → 1.5)
    const aliquotaIr = await screen.findByLabelText(/alíquota.*imposto 1/i);
    expect(aliquotaIr).toHaveValue(1.5);
    expect(screen.getByLabelText(/tipo do imposto 1/i)).toHaveValue('IR');

    // Altera a alíquota do IR para 2%
    fireEvent.change(aliquotaIr, { target: { value: '2' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /salvar alterações/i }));
    });

    await waitFor(() => expect(api.updateTaxRule).toHaveBeenCalledTimes(1));
    const [id, payload] = vi.mocked(api.updateTaxRule).mock.calls[0];
    expect(id).toBe(7);
    // PUT deve trazer os items editados (antes o bug enviava items: [])
    expect(payload.items).toEqual([
      { taxType: 'IR', rate: 0.02 },
      { taxType: 'CSLL', rate: 0.01 },
    ]);
    expect(payload.codigoReceita).toBe(1234);
    expect(payload.description).toBe('IRPJ retido na fonte');
    expect(onSuccess).toHaveBeenCalled();
  });

  it('modo editar: mostra erro da API em vez de fechar como sucesso', async () => {
    vi.mocked(api.updateTaxRule).mockResolvedValue({
      data: null,
      status: 400,
      errorMessage: 'Código de receita inválido',
    } as any);

    const { onSuccess, onClose } = renderDrawer('editar', regraMock);

    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: /salvar alterações/i }));
    });

    await waitFor(() => expect(api.updateTaxRule).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Código de receita inválido')).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('modo novo: envia createTaxRuleVersion com codEfd e items', async () => {
    vi.mocked(api.createTaxRuleVersion).mockResolvedValue({
      data: regraMock,
      status: 201,
      errorMessage: null,
    } as any);

    const { onSuccess } = renderDrawer('novo');

    fireEvent.change(screen.getByLabelText(/código efd/i), { target: { value: '1708' } });
    fireEvent.change(screen.getByLabelText(/data início vigência/i), { target: { value: '2026-01-01' } });
    await waitFor(() => expect(api.getOpcoesReceitaPorEfd).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText(/código de receita/i), { target: { value: '1234' } });
    fireEvent.change(screen.getByLabelText(/descrição/i), { target: { value: 'Nova regra' } });

    // Adiciona um imposto
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /adicionar imposto/i }));
    });
    fireEvent.change(screen.getByLabelText(/tipo do imposto 1/i), { target: { value: 'ir' } });
    fireEvent.change(screen.getByLabelText(/alíquota.*imposto 1/i), { target: { value: '1.5' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /criar regra/i }));
    });

    await waitFor(() => expect(api.createTaxRuleVersion).toHaveBeenCalledTimes(1));
    const payload = vi.mocked(api.createTaxRuleVersion).mock.calls[0][0];
    expect(payload.codEfd).toBe(1708);
    expect(payload.items).toEqual([{ taxType: 'IR', rate: 0.015 }]);
    expect(onSuccess).toHaveBeenCalled();
  });

  it('bloqueia salvar com alíquota inválida (tipo vazio)', async () => {
    renderDrawer('novo');

    fireEvent.change(screen.getByLabelText(/código efd/i), { target: { value: '1708' } });
    fireEvent.change(screen.getByLabelText(/data início vigência/i), { target: { value: '2026-01-01' } });
    await waitFor(() => expect(api.getOpcoesReceitaPorEfd).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText(/código de receita/i), { target: { value: '1234' } });
    fireEvent.change(screen.getByLabelText(/descrição/i), { target: { value: 'Regra' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /adicionar imposto/i }));
    });
    // Deixa o tipo vazio → deve bloquear
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /criar regra/i }));
    });

    expect(await screen.findByText(/todos os tipos de imposto/i)).toBeInTheDocument();
    expect(api.createTaxRuleVersion).not.toHaveBeenCalled();
  });
});
