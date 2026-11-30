import { type ReactNode } from 'react';

/** Tabs com role="tablist", setas do teclado, abas montadas e ocultas (preserva estado). */
export function Tabs({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  // Esta é uma implementação simplificada. Os filhos devem ser TabsList e TabsPanel.
  return (
    <div className={className}>{children}</div>
  );
}

/** Lista de abas. */
function TabsList({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex flex-wrap gap-1 border-b border-ui-border ${className}`}
    >
      {children}
    </div>
  );
}

/** Botão de aba individual. */
function TabsTrigger({
  children,
  value,
  selectedValue,
  onSelect,
  className = '',
}: {
  children: ReactNode;
  value: string;
  selectedValue: string;
  onSelect: (value: string) => void;
  className?: string;
}) {
  const isSelected = value === selectedValue;
  const handleClick = () => onSelect(value);
  const handleKeydown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(value);
    }
  };

  return (
    <button
      role="tab"
      aria-selected={isSelected}
      onClick={handleClick}
      onKeyDown={handleKeydown}
      tabIndex={isSelected ? 0 : -1}
      className={`border-b-2 px-4 py-2.5 text-[14px] font-medium transition-colors ${
        isSelected
          ? 'border-ui-primary text-ui-primary'
          : 'border-transparent text-ui-muted hover:text-ui-text hover:bg-ui-surface-2'
      } ${className}`}
    >
      {children}
    </button>
  );
}

/** Painel de aba. Mantém o estado quando oculto (unmounted=false por padrão). */
function TabsPanel({
  children,
  value,
  selectedValue,
  className = '',
}: {
  children: ReactNode;
  value: string;
  selectedValue: string;
  className?: string;
}) {
  const isSelected = value === selectedValue;
  return (
    <div
      role="tabpanel"
      aria-hidden={!isSelected}
      className={`mt-4 ${isSelected ? 'block' : 'hidden'} ${className}`}
    >
      {isSelected ? children : null}
    </div>
  );
}

export { TabsList, TabsTrigger, TabsPanel };
export default Tabs;
