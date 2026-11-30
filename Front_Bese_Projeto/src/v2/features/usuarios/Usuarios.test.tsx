import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as api from '../../../services/api';
import type { UserDto } from '../../../types';
import Usuarios from './Usuarios';

vi.mock('../../../services/api', () => ({
  getAllUsers: vi.fn(),
  getUserByCpf: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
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

const usuarios: UserDto[] = [
  { id: 1, name: 'João Lima', cpf: '11144477735', role: 'ADMIN' },
  { id: 2, name: 'Ana Costa', cpf: '12345678909', role: 'USER' },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <div className="ui-v2">
        <Usuarios />
      </div>
    </MemoryRouter>
  );
}

describe('Usuários', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getAllUsers).mockResolvedValue({
      data: {
        content: usuarios,
        pageNumber: 0,
        pageSize: 10,
        totalElements: 2,
        totalPages: 1,
        isLast: true,
      },
      status: 200,
      errorMessage: null,
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('lista usuários com CPF mascarado e perfil', async () => {
    renderPage();

    expect(await screen.findByText('João Lima')).toBeInTheDocument();
    expect(screen.getByText('***.***.***-35')).toBeInTheDocument();
    expect(screen.getByText('***.***.***-09')).toBeInTheDocument();
    expect(screen.getAllByText('ADMIN').length).toBeGreaterThan(0);
  });

  it('coluna AÇÕES renderiza botões com ícone visível (svg com tamanho)', async () => {
    // Regressão: os <svg> de ação não tinham classe de tamanho e a célula
    // parecia vazia no navegador. O botão precisa existir e o svg ter .ui-icon.
    renderPage();

    const editar = await screen.findAllByRole('button', { name: /editar usuário/i });
    const excluir = screen.getAllByRole('button', { name: /^excluir$/i });
    expect(editar.length).toBe(2);
    expect(excluir.length).toBe(2);

    for (const btn of [...editar, ...excluir]) {
      expect(btn.querySelector('svg.ui-icon')).not.toBeNull();
      expect(btn.closest('td')?.className).toContain('sticky');
    }
  });

  it('busca usuário por CPF', async () => {
    vi.mocked(api.getUserByCpf).mockResolvedValue({
      data: usuarios[1],
      status: 200,
      errorMessage: null,
    });
    renderPage();
    await screen.findByText('João Lima');

    fireEvent.change(screen.getByLabelText(/buscar usuário por cpf/i), {
      target: { value: '123.456.789-09' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^buscar$/i }));
    });

    await waitFor(() => {
      expect(screen.getByText('Ana Costa')).toBeInTheDocument();
      expect(screen.queryByText('João Lima')).not.toBeInTheDocument();
    });
    expect(api.getUserByCpf).toHaveBeenCalledWith('12345678909');
  });

  it('exclui usuário após confirmação com status 204', async () => {
    vi.mocked(api.deleteUser).mockResolvedValue({ data: undefined, status: 204, errorMessage: null });
    renderPage();
    await screen.findByText('João Lima');

    const excluirBtns = await screen.findAllByRole('button', {
      name: /^excluir$/i,
    });
    fireEvent.click(excluirBtns[0]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/deseja realmente excluir/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /^excluir$/i }));

    await waitFor(() => {
      expect(api.deleteUser).toHaveBeenCalledWith(1);
      expect(api.getAllUsers).toHaveBeenCalledTimes(2);
    });
  });
});
