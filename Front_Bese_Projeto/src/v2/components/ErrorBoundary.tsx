import { Component, type ReactNode } from 'react';
import { Alert } from './Alert';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Captura erros de renderização das telas v2 e exibe uma mensagem em vez de
 * tela branca. O shell (sidebar/topbar) continua visível.
 *
 * Precisa ser class component: React só entrega erros de render para
 * error boundaries via getDerivedStateFromError/componentDidCatch (classe).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ui-v2] erro de render capturado:', error, info.componentStack);
  }

  handleReload = () => {
    this.setState({ error: null });
    window.location.reload();
  };

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Alert variant="danger">Ocorreu um erro ao renderizar esta tela.</Alert>
          <p className="mt-2 max-w-lg text-[13px] text-ui-muted">{this.state.error.message}</p>
          <button
            onClick={this.handleReload}
            className="mt-4 rounded-ui-md bg-ui-primary px-4 py-2.5 text-[15px] font-semibold text-ui-on-primary transition-colors hover:bg-ui-primary-hover focus-visible:ring-2 focus-visible:ring-ui-ring"
          >
            Recarregar página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
