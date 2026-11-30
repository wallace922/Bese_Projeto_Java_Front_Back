import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GlobalSearch } from './GlobalSearch';
import { UserMenu } from './UserMenu';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Button } from '../components/Button';
import { IconButton } from '../components/IconButton';
import { useTheme } from '../theme/ThemeProvider';
import { NAVIGATION } from '../navigation';

const NEW_ITEMS = [
  { label: 'Nova Nota de Pagamento', path: '/v2/notas' },
  { label: 'Novo Vínculo', path: '/v2/vinculos' },
  { label: 'Nova Empresa', path: '/v2/empresas' },
  { label: 'Novo Empenho', path: '/v2/empenhos' },
  { label: 'Novo Planejamento', path: '/v2/planejamentos' },
  { label: 'Nova Regra de Imposto', path: '/v2/regras-imposto' },
];

/** Resolve o rótulo da rota atual a partir do menu declarativo. */
function useCurrentLabel(pathname: string): string {
  const clean = pathname.replace(/\/$/, '') || '/v2';
  for (const group of NAVIGATION) {
    if (group.path && group.path.replace(/\/$/, '') === clean) return group.label;
    for (const child of group.children ?? []) {
      if (child.path.replace(/\/$/, '') === clean) return child.label;
    }
  }
  return 'Página';
}

/** Topbar com toggle de sidebar, breadcrumbs, busca global, "+ Novo", tema e UserMenu. */
export function Topbar() {
  const { theme, toggleTheme } = useTheme();
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const newMenuRef = useRef<HTMLDivElement>(null);

  const currentLabel = useCurrentLabel(location.pathname);
  const breadcrumbItems = [
    { label: 'Início', href: '/v2' },
    ...(location.pathname !== '/v2' && location.pathname !== '/v2/'
      ? [{ label: currentLabel }]
      : []),
  ];

  // Fecha o menu "+ Novo" ao clicar fora
  useEffect(() => {
    if (!newMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (newMenuRef.current && !newMenuRef.current.contains(e.target as Node)) {
        setNewMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [newMenuOpen]);

  // Fecha o menu ao trocar de rota
  useEffect(() => {
    setNewMenuOpen(false);
  }, [location.pathname]);

  const handleNovo = (path: string) => {
    setNewMenuOpen(false);
    navigate(path);
  };

  return (
    <header className="ui-layer-topbar sticky top-0 z-40">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 lg:px-6">
        {/* Botão de recolher sidebar */}
        <button
          className="mr-1 flex h-9 w-9 items-center justify-center rounded-ui-md border border-ui-border bg-ui-surface text-ui-text transition-colors hover:border-ui-border-strong hover:bg-ui-surface-2 focus-visible:ring-2 focus-visible:ring-ui-ring"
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
        <div className="hidden md:flex flex-1 max-w-lg mx-4 justify-center">
          <GlobalSearch />
        </div>

        {/* Botão "+ Novo" */}
        <div className="relative" ref={newMenuRef}>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setNewMenuOpen((p) => !p)}
            aria-expanded={newMenuOpen}
            aria-haspopup="menu"
          >
            + Novo
          </Button>
          {newMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 bg-ui-surface border border-ui-border rounded-ui-lg shadow-ui-md z-50 py-1"
            >
              {NEW_ITEMS.map((item) => (
                <button
                  key={item.path}
                  role="menuitem"
                  onClick={() => handleNovo(item.path)}
                  className="w-full text-left px-4 py-2 text-sm text-ui-text hover:bg-ui-surface-2 transition-colors"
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
          className="border border-transparent hover:border-ui-border"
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
