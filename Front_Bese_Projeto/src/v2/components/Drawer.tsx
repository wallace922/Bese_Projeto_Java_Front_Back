import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ConfirmDialog } from './ConfirmDialog';

export type DrawerSize = 'md' | 'lg' | 'xl' | 'full';

const widthClasses: Record<DrawerSize, string> = {
  md: 'w-full sm:w-[40rem]',
  lg: 'w-full sm:w-[52rem]',
  xl: 'w-full sm:w-[68rem]',
  full: 'w-full',
};

/** Drawer lateral direito com createPortal dentro de .ui-v2.
 * Suporta aviso de alterações não salvas (dirty). */
export function Drawer({
  isOpen,
  onClose,
  title,
  size = 'lg',
  children,
  dirty = false,
  onDiscard,
  className = '',
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: DrawerSize;
  children: ReactNode;
  /** Se verdadeiro, exibe aviso ao tentar fechar com alterações não salvas */
  dirty?: boolean;
  onDiscard?: () => void;
  className?: string;
}) {
  const prevFocus = useRef<HTMLElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [confirmDiscard, setConfirmDiscard] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    prevFocus.current = document.activeElement as HTMLElement;
    document.body.style.overflow = 'hidden';

    const focusable = containerRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.focus();

    return () => {
      document.body.style.overflow = '';
      prevFocus.current?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (dirty && !confirmDiscard) {
          setConfirmDiscard(true);
        } else {
          onClose();
        }
      }
    };

    document.addEventListener('keydown', handleKeydown);
    return () => document.removeEventListener('keydown', handleKeydown);
  }, [isOpen, dirty, confirmDiscard, onClose]);

  const handleClose = () => {
    if (dirty && !confirmDiscard) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  const uiRoot = document.querySelector('.ui-v2');

  return createPortal(
    <div
      className="fixed inset-0 z-50"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="fixed inset-0 bg-ui-bg/60 backdrop-blur-sm" />
      <div
        ref={containerRef}
        className={`fixed top-0 right-0 h-full border-l border-ui-border bg-ui-surface shadow-ui-md flex flex-col ${widthClasses[size]} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'drawer-title' : undefined}
      >
        <div className="flex items-center justify-between border-b border-ui-border px-5 py-4">
          {title && (
            <h2 id="drawer-title" className="text-xl font-bold tracking-tight text-ui-text">
              {title}
            </h2>
          )}
          <button
            onClick={handleClose}
            className="rounded-ui-md p-1.5 text-ui-muted transition-colors hover:bg-ui-surface-2 hover:text-ui-text focus-visible:ring-2 focus-visible:ring-ui-ring"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>

      {confirmDiscard && dirty && onDiscard && (
        <ConfirmDialog
          isOpen={confirmDiscard}
          onClose={() => setConfirmDiscard(false)}
          onConfirm={() => {
            setConfirmDiscard(false);
            onDiscard();
            onClose();
          }}
          title="Descartar alterações?"
          message="Você tem alterações não salvas. Deseja realmente sair?"
          confirmLabel="Descartar"
          cancelLabel="Cancelar"
          confirmVariant="danger"
        />
      )}
    </div>,
    uiRoot ?? document.body
  );
}

export default Drawer;
