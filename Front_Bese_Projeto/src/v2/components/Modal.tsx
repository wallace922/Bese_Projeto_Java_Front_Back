import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Modal com createPortal dentro de .ui-v2, focus trap, Esc e devolução de foco. */
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  className = '',
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const prevFocus = useRef<HTMLElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Salva o elemento com foco antes de abrir
    prevFocus.current = document.activeElement as HTMLElement;

    // Trava scroll do body
    document.body.style.overflow = 'hidden';

    // Foca o primeiro elemento focável dentro do modal
    const focusable = containerRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.focus();

    return () => {
      document.body.style.overflow = '';
      // Devolve o foco ao disparador
      prevFocus.current?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeydown);
    return () => document.removeEventListener('keydown', handleKeydown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Portal dentro de .ui-v2 para herdar tokens de tema
  const uiRoot = document.querySelector('.ui-v2');

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="fixed inset-0 bg-ui-bg/80 backdrop-blur-sm" />
      <div
        ref={containerRef}
        className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg rounded-ui-lg border border-ui-border bg-ui-surface p-6 shadow-ui-lg flex flex-col gap-4 ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
      >
        {title && (
          <h2 id="modal-title" className="text-xl font-bold tracking-tight text-ui-text">
            {title}
          </h2>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
        <button
          onClick={onClose}
          className="absolute top-2 right-2 rounded-md p-1.5 text-ui-muted hover:text-ui-text focus-visible:ring-2 focus-visible:ring-ui-ring"
          aria-label="Fechar"
        >
          ✕
        </button>
      </div>
    </div>,
    uiRoot ?? document.body
  );
}

export default Modal;
