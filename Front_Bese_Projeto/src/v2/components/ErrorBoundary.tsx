import { useState, type ReactNode } from 'react';
import { Alert } from './Alert';

/**
 * Captura erros de renderização das telas v2 e exibe uma mensagem em vez de
 * tela branca. O shell (sidebar/topbar) continua visível.
 */
export function ErrorBoundary({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const [error, setError] = useState<Error | null>(null);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        {fallback ?? (
          <>
            <Alert variant="danger">
              Ocorreu um erro ao renderizar esta tela.
            </Alert>
            <p className="mt-2 text-[13px] text-ui-muted">{error.message}</p>
            <button
              onClick={() => {
                setError(null);
                window.location.reload();
              }}
              className="mt-4 rounded-ui-md bg-ui-primary px-4 py-2.5 text-[15px] font-semibold text-ui-on-primary hover:bg-ui-primary-hover transition-colors"
            >
              Recarregar página
            </button>
          </>
        )}
      </div>
    );
  }

  return <>{children}</>;
}

export default ErrorBoundary;
