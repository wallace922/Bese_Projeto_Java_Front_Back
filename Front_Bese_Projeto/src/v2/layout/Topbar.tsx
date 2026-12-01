import { useLocation } from 'react-router-dom';
import { GlobalSearch } from './GlobalSearch';
import { UserMenu } from './UserMenu';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { IconButton } from '../components/IconButton';
import { useTheme } from '../theme/ThemeProvider';
import { NAVIGATION } from '../navigation';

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

/** Topbar com toggle de sidebar, breadcrumbs, tema e UserMenu.
 * (Sem "+ Novo" global: cada tela tem sua própria ação primária contextual.
 *  Sem botão de busca: a busca global segue ativa só pelo atalho Ctrl/⌘+K ou "/".) */
export function Topbar() {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const currentLabel = useCurrentLabel(location.pathname);
  const breadcrumbItems = [
    { label: 'Início', href: '/v2' },
    ...(location.pathname !== '/v2' && location.pathname !== '/v2/'
      ? [{ label: currentLabel }]
      : []),
  ];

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

        {/* Direita: tema + perfil do usuário */}
        <div className="flex flex-1 md:flex-none items-center justify-end gap-2">
          <IconButton
            ariaLabel={theme === 'light' ? 'Alternar para tema escuro' : 'Alternar para tema claro'}
            variant="default"
            onClick={toggleTheme}
            className="border border-transparent hover:border-ui-border"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </IconButton>

          <UserMenu />
        </div>
      </div>

      {/* Busca global sem botão visual na topbar — abre só com Ctrl/⌘+K ou "/" */}
      <GlobalSearch showTrigger={false} />
    </header>
  );
}

export default Topbar;
