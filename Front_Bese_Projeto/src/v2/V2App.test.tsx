import { describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import V2App from './V2App';
import * as api from '../services/api';

vi.mock('../services/api', () => ({
  getAllPaymentEmpenhos: vi.fn(),
  getPaymentEmpenhoSemPlanejamento: vi.fn(),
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

    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <V2App />
      </MemoryRouter>
    );

    const root = container.querySelector('.ui-v2');
    expect(root).not.toBeNull();
    await waitFor(() => expect(root).toHaveAttribute('data-theme', 'light'));
  });
});
