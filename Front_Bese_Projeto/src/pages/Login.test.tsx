import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login';
import { AuthProvider } from '../contexts/AuthContext';
import { api } from '../services/api';

vi.mock('../services/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exibe erro quando CPF ou senha estão vazios', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Login />
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /entrar/i }));
    expect(screen.getByText(/preencha todos os campos/i)).not.toBeNull();
  });

  it('exibe erro quando credenciais são inválidas', async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error('401'));

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Login />
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.change(screen.getByLabelText(/cpf/i), { target: { value: '11144477735' } });
    fireEvent.change(screen.getByLabelText(/senha/i), { target: { value: 'senha_errada' } });
    fireEvent.click(screen.getByRole('button', { name: /entrar/i }));

    await waitFor(() => {
      expect(screen.getByText(/cpf ou senha inválidos/i)).not.toBeNull();
    });
  });
});
