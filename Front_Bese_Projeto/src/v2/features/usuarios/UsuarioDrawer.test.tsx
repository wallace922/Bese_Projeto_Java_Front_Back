import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ToastProvider } from '../../../contexts/ToastContext';
import * as api from '../../../services/api';
import type { UserDto } from '../../../types';
import UsuarioDrawer from './UsuarioDrawer';

vi.mock('../../../services/api', () => ({
  createUser: vi.fn(),
  updateUser: vi.fn(),
}));

const usuario: UserDto = {
  id: 7,
  name: 'Maria Silva',
  cpf: '11144477735',
  role: 'USER',
};

function renderDrawer(props: Partial<React.ComponentProps<typeof UsuarioDrawer>> = {}) {
  return render(
    <ToastProvider>
      <UsuarioDrawer
        isOpen
        mode="novo"
        record={null}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        {...props}
      />
    </ToastProvider>
  );
}

describe('UsuarioDrawer', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('cria usuário com CPF só dígitos e senha', async () => {
    vi.mocked(api.createUser).mockResolvedValue({
      data: usuario,
      status: 201,
      errorMessage: null,
    });
    const onClose = vi.fn();
    const onSuccess = vi.fn();

    renderDrawer({ onClose, onSuccess });

    fireEvent.change(screen.getByLabelText(/^nome/i), { target: { value: 'Maria Silva' } });
    fireEvent.change(screen.getByLabelText(/^cpf/i), { target: { value: '111.444.777-35' } });
    fireEvent.change(screen.getByLabelText(/^senha/i), { target: { value: 'senha123' } });
    fireEvent.click(screen.getByRole('button', { name: /criar usuário/i }));

    await waitFor(() => {
      expect(api.createUser).toHaveBeenCalledWith({
        name: 'Maria Silva',
        cpf: '11144477735',
        password: 'senha123',
        role: 'USER',
      });
    });
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('edita nome e perfil sem enviar senha em branco', async () => {
    vi.mocked(api.updateUser).mockResolvedValue({
      data: { ...usuario, name: 'Maria Souza', role: 'ADMIN' },
      status: 200,
      errorMessage: null,
    });

    renderDrawer({ mode: 'editar', record: usuario });

    fireEvent.change(screen.getByLabelText(/^nome/i), { target: { value: 'Maria Souza' } });
    fireEvent.change(screen.getByLabelText(/^perfil/i), { target: { value: 'ADMIN' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar alterações/i }));

    await waitFor(() => {
      expect(api.updateUser).toHaveBeenCalledWith(7, {
        name: 'Maria Souza',
        role: 'ADMIN',
      });
    });
    expect(api.createUser).not.toHaveBeenCalled();
  });

  it('rejeita CPF incompleto e senha curta', async () => {
    renderDrawer();

    fireEvent.change(screen.getByLabelText(/^nome/i), { target: { value: 'Maria Silva' } });
    fireEvent.change(screen.getByLabelText(/^cpf/i), { target: { value: '12345' } });
    fireEvent.change(screen.getByLabelText(/^senha/i), { target: { value: 'senha123' } });

    expect(screen.getByRole('button', { name: /criar usuário/i })).toBeDisabled();
    expect(api.createUser).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/^cpf/i), { target: { value: '11144477735' } });
    fireEvent.change(screen.getByLabelText(/^senha/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /criar usuário/i }));

    expect(await screen.findByText(/senha deve ter pelo menos 6 caracteres/i)).toBeInTheDocument();
    expect(api.createUser).not.toHaveBeenCalled();
  });
});
