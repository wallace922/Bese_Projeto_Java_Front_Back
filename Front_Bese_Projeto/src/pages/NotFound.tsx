import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/** Página 404 da v1. */
export default function NotFound() {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Enquanto carrega a sessão, mostra spinner (mesmo padrão de PrivateRoute/AdminRoute)
  if (loading) {
    return (
      <div
        role="status"
        aria-label="Carregando sessão"
        className="flex h-screen items-center justify-center"
      >
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  // Sem sessão: redireciona para /login SEM state.from
  // (evita que o login devolva o usuário a uma rota inexistente, causando loop 404)
  if (!isAuthenticated) {
    useEffect(() => {
      navigate('/login', { replace: true });
    }, [navigate]);

    return null;
  }

  // Autenticado: exibe página "Não encontrado" com link para o dashboard
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center px-4">
      <h1 className="text-4xl font-bold text-ui-text">Página não encontrada</h1>
      <p className="mt-2 text-ui-muted">
        O caminho <code className="font-mono text-ui-muted">{location.pathname}</code> não existe.
      </p>
      <button
        onClick={() => navigate('/', { replace: true })}
        className="mt-6 px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
      >
        Voltar ao início
      </button>
    </div>
  );
}
