import { useNavigate } from 'react-router-dom';

/** Página 404 da v2 — dentro do shell, com link para Início. */
export default function NotFoundV2() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center p-4">
      <h1 className="text-3xl font-bold text-ui-text">Página não encontrada (v2)</h1>
      <p className="mt-2 text-ui-muted">
        O caminho solicitado não existe na interface v2.
      </p>
      <button
        onClick={() => navigate('/v2', { replace: true })}
        className="mt-6 px-6 py-2 rounded-ui-lg bg-ui-primary text-ui-on-primary hover:bg-ui-primary-hover transition-colors"
      >
        Voltar ao Início
      </button>
    </div>
  );
}
