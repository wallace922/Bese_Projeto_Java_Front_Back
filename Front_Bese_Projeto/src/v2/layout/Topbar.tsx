import { useState } from 'react';
import { GlobalSearch } from './GlobalSearch';
import { UserMenu } from './UserMenu';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Button } from '../components/Button';
import { IconButton } from '../components/IconButton';
import { useTheme } from '../theme/ThemeProvider';

const NEW_ITEMS = [
  { label: 'Nova Nota de Pagamento', path: '/v2/notas' },
  { label: 'Novo Vínculo', path: '/v2/vinculos' },
  { label: 'Nova Empresa', path: '/v2/empresas' },
  { label: 'Novo Empenho', path: '/v2/empenhos' },
  { label: 'Novo Planejamento', path: '/v2/planejamentos' },
  { label: 'Nova Regra de Imposto', path: '/v2/regras-imposto' },
];

/** Topbar com toggle de sidebar, breadcrumbs, busca global, "+ Novo", tema e UserMenu. */
export function Topbar() {
  const { theme, toggleTheme } = useTheme();
  const [newMenuOpen, setNewMenuOpen] = useState(false);

  // Monta breadcrumbs simples (estático por enquanto)
  const breadcrumbItems = [
    { label: 'Início', href: '/v2' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ui-border bg-ui-bg/80 backdrop-blur-md">
      <div className="flex items-center justify-between px-4 py-3">
        {/* Botão de recolher sidebar */}
        <button
          className="w-8 h-8 rounded-lg border border-ui-border bg-ui-surface flex items-center justify-center text-ui-text hover:bg-ui-surface-2 focus-visible:ring-2 focus-visible:ring-ui-ring mr-2"
          aria-label="Alternar sidebar"
          onClick={() => window.dispatchEvent(new Event('ui-v2:toggle-sidebar'))}
        >
          ☰
        </button>

        {/* Breadcrumbs */}
        <div className="hidden md:flex flex-1 max-w-md">
          <Breadcrumbs items={breadcrumbItems} />
        </div>

        {/* Busca global */}
        <div className="hidden md:flex flex-1 max-w-lg mx-4">
          <GlobalSearch />
        </div>

        {/* Botão "+ Novo" */}
        <div className="relative">
          <Button variant="primary" size="sm" onClick={() => setNewMenuOpen((p) => !p)}>
            + Novo
          </Button>
          {newMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-ui-surface border border-ui-border rounded-lg shadow-ui-md z-50">
              {NEW_ITEMS.map((item) => (
                <button
                  key={item.path}
                  onClick={() => setNewMenuOpen(false)}
                  className="w-full text-left px-4 py-2 text-sm text-ui-text hover:bg-ui-surface-2 transition-colors border-b border-ui-border/50 last:border-0"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tema */}
        <IconButton
          ariaLabel={theme === 'light' ? 'Alternar para tema escuro' : 'Alternar para tema claro'}
          variant="default"
          onClick={toggleTheme}
        >
          {theme === 'dark' ? '☀' : '☾'}
        </IconButton>

        {/* UserMenu */}
        <UserMenu />
      </div>
    </header>
  );
}

export default Topbar;
