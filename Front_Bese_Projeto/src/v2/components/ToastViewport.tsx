import { useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from '../../contexts/ToastContext';
import { Alert } from './Alert';

/** ToastViewport da v2: mesma API useToast, aria-live="polite", cores por tokens.
 * Renderiza via createPortal dentro de .ui-v2 para herdar tokens de tema. */
export function ToastViewport() {
  const { toasts, dismiss } = useToast();

  const dismissToast = useCallback(
    (id: number) => {
      dismiss(id);
    },
    [dismiss]
  );

  const uiRoot = document.querySelector('.ui-v2');

  const kindConfig: Record<string, { title: string; variant: Parameters<typeof Alert>[0]['variant'] }> = {
    success: { title: 'Sucesso', variant: 'success' },
    error: { title: 'Erro', variant: 'danger' },
    info: { title: 'Informação', variant: 'info' },
  };

  return createPortal(
    <div
      className="fixed top-4 right-4 z-60 flex flex-col gap-2 pointer-events-none"
      role="region"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const config = kindConfig[toast.kind];
        return (
          <div
            key={toast.id}
            className="pointer-events-auto w-full max-w-sm"
          >
            <Alert
              variant={config.variant}
              onClose={() => dismissToast(toast.id)}
            >
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 text-sm font-bold">
                  {config.title}
                </span>
                <span className="text-sm">{toast.message}</span>
              </div>
            </Alert>
          </div>
        );
      })}
    </div>,
    uiRoot ?? document.body
  );
}

export default ToastViewport;
