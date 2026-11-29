import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PrivateRoute from './PrivateRoute';
import { AuthProvider } from '../contexts/AuthContext';
import { api } from '../services/api';

vi.mock('../services/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

describe('PrivateRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza spinner com role="status" e aria-label enquanto carrega a sessão', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/busca']}>
          <Routes>
            <Route path="/busca" element={<PrivateRoute><div>Conteúdo</div></PrivateRoute>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    const spinner = screen.getByRole('status');
    expect(spinner.getAttribute('aria-label')).toBe('Carregando sessão');
  });

  it('não renderiza o conteúdo protegido enquanto loading=true', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/busca']}>
          <Routes>
            <Route path="/busca" element={<PrivateRoute><div data-testid="conteudo">Busca</div></PrivateRoute>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.queryByTestId('conteudo')).toBeNull();
    expect(screen.getByRole('status')).not.toBeNull();
  });

  it('redireciona para /login quando sessão é inválida', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('401'));

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/busca']}>
          <Routes>
            <Route path="/login" element={<div data-testid="login">Login</div>} />
            <Route path="/busca" element={<PrivateRoute><div>Conteúdo</div></PrivateRoute>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.queryByRole('status')).toBeNull();
    });

    // Após falha na sessão, deve redirecionar para /login
    expect(screen.getByTestId('login')).not.toBeNull();
  });
});
