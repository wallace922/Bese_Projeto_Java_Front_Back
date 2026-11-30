import { useEffect, useState, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import { IconButton } from '../components/IconButton';
import { Badge } from '../components/Badge';
import { NAVIGATION, type NavItem } from '../navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getPaymentEmpenhoSemPlanejamento } from '../../services/api';

const SIDEBAR_KEY = 'ui-v2:sidebar';
const BREAKPOINT_EXPANDED = 1280;
const BREAKPOINT_DRAWER = 768;

export type SidebarMode = 'expanded' | 'collapsed' | 'drawer';

function getInitialMode(): SidebarMode {
  if (typeof window === 'undefined') return 'expanded';
  const width = window.innerWidth;
  if (width < BREAKPOINT_DRAWER) return 'drawer';
  if (width < BREAKPOINT_EXPANDED) return 'collapsed';
  const saved = localStorage.getItem(SIDEBAR_KEY);
  return (saved === 'collapsed' || saved === 'expanded') ? saved as SidebarMode : 'expanded';
}

/** Sidebar com 3 estados responsivos e badge PFNR em tempo real. */
export function Sidebar() {
  const { user } = useAuth();
  const [mode, setMode] = useState<SidebarMode>(getInitialMode);
  const [pfnrTotal, setPfnrTotal] = useState<number | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Busca badge PFNR ao montar (§7.1: sem polling)
  useEffect(() => {
    getPaymentEmpenhoSemPlanejamento(0, 1).then((result) => {
      if (result.data) {
        setPfnrTotal(result.data.totalElements ?? 0);
      }
    });
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w < BREAKPOINT_DRAWER) {
        setMode('drawer');
        setIsDrawerOpen(false);
      } else if (w < BREAKPOINT_EXPANDED) {
        setMode('collapsed');
        setIsDrawerOpen(false);
      } else {
        setMode('expanded');
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Itens visíveis conforme role
  const visibleItems = NAVIGATION.filter((item) => {
    if (item.role && user?.role !== item.role) return false;
    if (item.children) {
      item.children = item.children.filter((child) => {
        if (child.role && user?.role !== child.role) return false;
        return true;
      });
    }
    return true;
  }) as NavItem[];

  const toggleMode = useCallback(() => {
    if (mode === 'drawer') {
      setIsDrawerOpen((prev) => !prev);
      return;
    }
    const next: SidebarMode = mode === 'expanded' ? 'collapsed' : 'expanded';
    setMode(next);
    localStorage.setItem(SIDEBAR_KEY, next);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'drawer') setIsDrawerOpen(false);
  }, [mode]);

  // Botão "Alternar sidebar" da Topbar (componentes sem estado compartilhado).
  useEffect(() => {
    const handler = () => toggleMode();
    window.addEventListener('ui-v2:toggle-sidebar', handler);
    return () => window.removeEventListener('ui-v2:toggle-sidebar', handler);
  }, [toggleMode]);

  return (
    <>
      {/* Botão de toggle (mobile/desktop) */}
      <button
        onClick={toggleMode}
        className="fixed top-4 left-4 z-50 md:hidden p-2 rounded-ui-lg bg-ui-surface border border-ui-border text-ui-text hover:bg-ui-surface-2 focus-visible:ring-2 focus-visible:ring-ui-ring"
        aria-label={mode === 'drawer' ? 'Fechar menu' : 'Abrir menu'}
      >
        ☰
      </button>

      {/* Overlay do drawer mobile */}
      {mode === 'drawer' && isDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-ui-bg/60 backdrop-blur-sm"
          onClick={() => setIsDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar: no desktop fica no fluxo (não cobre o conteúdo);
          no mobile vira drawer fixo. */}
      <nav
        className={`border-r border-ui-border bg-ui-surface transition-transform duration-300 ${
          mode === 'drawer'
            ? `fixed top-0 left-0 z-50 h-full w-full transform ${
                isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
              }`
            : `relative h-screen shrink-0 ${
                mode === 'collapsed' ? 'w-16' : 'w-64'
              }`
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo / marca */}
          <div className={`p-4 border-b border-ui-border ${
            mode === 'expanded' ? 'flex items-center gap-2' : 'justify-center'
          }`}>
            {mode === 'expanded' && (
              <>
                <span className="text-lg font-bold leading-none tracking-tight text-ui-primary">BESE</span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-ui-muted">Tesouraria v2</span>
              </>
            )}
          </div>

          {/* Itens do menu */}
          <div className="flex-1 overflow-y-auto py-2">
            {visibleItems.map((group) => {
              if (group.group) {
                return (
                  <div key={group.group} className="mb-2">
                    <div className={`px-3 mb-1 ${mode === 'expanded' ? 'ml-2' : ''}`}>
                      <span className="text-[11px] uppercase tracking-wider font-bold text-ui-muted">
                        {group.group}
                      </span>
                    </div>
                    {group.children?.map((child) => {
                      const pfnrBadge = child.badge === 'pfnr' && pfnrTotal != null && pfnrTotal > 0 ? (
                        <Badge variant="danger" className="ml-auto text-[11px]">{pfnrTotal}</Badge>
                      ) : null;
                      return (
                                        <NavLink
                          key={child.path}
                          to={child.path}
                          end={child.path === '/v2'}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 rounded-ui-md px-3 py-2.5 text-[15px] transition-colors ${
                              isActive
                                ? 'bg-ui-primary-soft font-semibold text-ui-primary-soft-text'
                                : 'text-ui-muted hover:bg-ui-surface-2 hover:text-ui-text'
                            } ${mode === 'collapsed' ? 'justify-center px-0' : ''}`
                          }
                          onClick={() => {
                            if (mode === 'drawer') setIsDrawerOpen(false);
                          }}
                        >
                          {mode === 'collapsed' ? (
                            <span className="w-5 text-center text-[13px] font-bold">
                              {child.icon?.charAt(0)}
                            </span>
                          ) : (
                            <>
                              <span className="w-5 text-center text-[13px] font-bold">
                                {child.icon?.charAt(0)}
                              </span>
                              <span className="truncate">{child.label}</span>
                              {pfnrBadge}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                );
              }
              return null;
            })}
          </div>

          {/* Rodapé com toggle compacto/expandido (apenas desktop) */}
          {mode !== 'drawer' && (
            <div className="p-2 border-t border-ui-border">
              <IconButton
                ariaLabel={mode === 'expanded' ? 'Ocultar menu' : 'Exibir menu'}
                variant="default"
                onClick={toggleMode}
                className="w-full text-[11px] text-ui-muted"
              >
                {mode === 'expanded' ? '◀' : '▶'}
              </IconButton>
            </div>
          )}
        </div>
      </nav>
    </>
  );
}

export default Sidebar;
