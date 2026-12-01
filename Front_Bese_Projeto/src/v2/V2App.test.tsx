import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import V2App from './V2App';
import * as api from '../services/api';

vi.mock('../services/api', () => ({
  getAllPaymentEmpenhos: vi.fn(),
  getPaymentEmpenhoSemPlanejamento: vi.fn(),
  countNpByStatus: vi.fn(),
  NP_STATUS_CHANGED_EVENT: 'ui-v2:np-status-changed',
}));

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'Admin', role: 'ADMIN' },
    isAuthenticated: true,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}));

const paginaVazia = {
  content: [],
  pageNumber: 0,
  pageSize: 1,
  totalElements: 0,
  totalPages: 0,
  isLast: true,
};

describe('V2App (raiz dos tokens ui-*)', () => {
  it('renderiza dentro de .ui-v2 e aplica o tema', async () => {
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: paginaVazia,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.getPaymentEmpenhoSemPlanejamento).mockResolvedValue({
      data: paginaVazia,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.countNpByStatus).mockResolvedValue({
      data: { status: 'A_PAGAR', total: 0 },
      status: 200,
      errorMessage: null,
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <V2App />
      </MemoryRouter>
    );

    const root = container.querySelector('.ui-v2');
    expect(root).not.toBeNull();
    await waitFor(() => expect(root).toHaveAttribute('data-theme', 'light'));
  });

  it('exibe badge de A_PAGAR na sidebar e card no Início com a contagem do endpoint', async () => {
    // Viewport largo para a sidebar ficar expandida (mostra os rótulos)
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1400 });
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: paginaVazia,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.getPaymentEmpenhoSemPlanejamento).mockResolvedValue({
      data: paginaVazia,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.countNpByStatus).mockResolvedValue({
      data: { status: 'A_PAGAR', total: 5 },
      status: 200,
      errorMessage: null,
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <V2App />
      </MemoryRouter>
    );

    // Badge ao lado de "Notas de Pagamento" na sidebar (só aparece se > 0)
    await waitFor(() => {
      const item = Array.from(container.querySelectorAll('a')).find((a) =>
        a.textContent?.includes('Notas de Pagamento')
      );
      expect(item).toBeTruthy();
      expect(item!.textContent).toContain('5');
    });
    expect(api.countNpByStatus).toHaveBeenCalledWith('A_PAGAR');

    // Card destaque na tela Início
    await waitFor(() => {
      const card = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Notas a Pagar (A_PAGAR)')
      );
      expect(card).toBeTruthy();
      expect(card!.textContent).toContain('5');
    });
  });

  it('oculta o badge de A_PAGAR quando a contagem é zero', async () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1400 });
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: paginaVazia,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.getPaymentEmpenhoSemPlanejamento).mockResolvedValue({
      data: paginaVazia,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.countNpByStatus).mockResolvedValue({
      data: { status: 'A_PAGAR', total: 0 },
      status: 200,
      errorMessage: null,
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <V2App />
      </MemoryRouter>
    );

    await waitFor(() => expect(api.countNpByStatus).toHaveBeenCalledWith('A_PAGAR'));
    // Aguarda o fetch resolver e garante que nenhum badge numérico foi renderizado no item
    await waitFor(() => {
      const item = Array.from(container.querySelectorAll('a')).find((a) =>
        a.textContent?.includes('Notas de Pagamento')
      );
      expect(item).toBeTruthy();
      expect(item!.querySelector('.ui-badge-pill')).toBeNull();
    });
  });

  it('não exibe o botão de busca (lupa) na topbar, mas Ctrl+K continua abrindo a busca global', async () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1400 });
    vi.mocked(api.getAllPaymentEmpenhos).mockResolvedValue({
      data: paginaVazia,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.getPaymentEmpenhoSemPlanejamento).mockResolvedValue({
      data: paginaVazia,
      status: 200,
      errorMessage: null,
    });
    vi.mocked(api.countNpByStatus).mockResolvedValue({
      data: { status: 'A_PAGAR', total: 0 },
      status: 200,
      errorMessage: null,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <V2App />
      </MemoryRouter>
    );

    // Sem o botão visual da lupa na topbar
    expect(screen.queryByRole('button', { name: /busca global/i })).toBeNull();
    expect(screen.queryByText('🔍')).toBeNull();

    // O atalho global Ctrl+K continua abrindo o modal de busca
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(
      await screen.findByPlaceholderText(/Ctrl\+K para buscar de qualquer tela/i)
    ).toBeInTheDocument();
  });
});
