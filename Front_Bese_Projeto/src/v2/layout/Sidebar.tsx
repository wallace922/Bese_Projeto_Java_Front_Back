import { useEffect, useState, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { IconButton } from '../components/IconButton';
import { NAVIGATION, type NavItem } from '../navigation';
import { useAuth } from '../../contexts/AuthContext';
import { getPaymentEmpenhoSemPlanejamento, countNpByStatus, NP_STATUS_CHANGED_EVENT } from '../../services/api';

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

/** Ícones SVG inline para o menu (sem dependência externa). */
const SIDEBAR_ICONS: Record<string, React.ReactNode> = {
  Home: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Link: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.73" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.72-1.73" />
    </svg>
  ),
  AlertCircle: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  FileText: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  Building: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3 6 2 6-2 2 3v14z" />
    </svg>
  ),
  Briefcase: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 3V2h18v2H3z" />
      <path d="M7 21v-6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6" />
    </svg>
  ),
  Calendar: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  Percent: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="19" y1="5" x2="5" y2="19" />
      <circle cx="6.5" cy="6.5" r="2.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </svg>
  ),
  Users: (
    <svg
      className="ui-sidebar-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
};

/** Renderiza o ícone da sidebar pelo nome. */
function SidebarIcon({ name }: { name: string }) {
  const Icon = SIDEBAR_ICONS[name];
  return Icon ? <>{Icon}</> : <span className="text-[11px]">{name.charAt(0)}</span>;
}

/** Sidebar com 3 estados responsivos, ícones consistentes e camadas visuais. */
export function Sidebar() {
  const { user } = useAuth();
  const [mode, setMode] = useState<SidebarMode>(getInitialMode);
  const [pfnrTotal, setPfnrTotal] = useState<number | null>(null);
  const [aPagarTotal, setAPagarTotal] = useState<number | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Busca badges ao montar (§7.1: sem polling) — PFNR e notas A_PAGAR.
  // Recarrega o contador de A_PAGAR quando uma NP é criada/atualizada
  // (evento ui-v2:np-status-changed disparado pela tela de Notas).
  useEffect(() => {
    const buscarPfnr = () => {
      getPaymentEmpenhoSemPlanejamento(0, 1).then((result) => {
        if (result.data) {
          setPfnrTotal(result.data.totalElements ?? 0);
        }
      });
    };
    const buscarAPagar = () => {
      countNpByStatus('A_PAGAR').then((result) => {
        if (result.data) {
          setAPagarTotal(result.data.total);
        }
      });
    };
    buscarPfnr();
    buscarAPagar();
    window.addEventListener(NP_STATUS_CHANGED_EVENT, buscarAPagar);
    return () => window.removeEventListener(NP_STATUS_CHANGED_EVENT, buscarAPagar);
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
        className="fixed top-4 left-4 z-50 md:hidden p-2.5 rounded-ui-lg bg-ui-surface border border-ui-border text-ui-text hover:bg-ui-surface-2 focus-visible:ring-2 focus-visible:ring-ui-ring"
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
        className={`ui-layer-sidebar transition-transform duration-300 ${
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
          <div className={`p-4 border-b border-ui-sidebar-border ${
            mode === 'expanded' ? 'flex items-center gap-2.5' : 'flex justify-center'
          }`}>
            {mode === 'expanded' ? (
              <>
                <img
                  src="/brasao.png"
                  alt="Brasão da Seção de Tesouraria"
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <div className="flex flex-col leading-tight">
                  <span className="text-[15px] font-bold tracking-tight text-ui-sidebar-active-text">BESE</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ui-sidebar-text">
                    Tesouraria v2
                  </span>
                </div>
              </>
            ) : (
              <img
                src="/brasao.png"
                alt="Brasão da Seção de Tesouraria"
                className="h-8 w-8 object-contain"
              />
            )}
          </div>

          {/* Itens do menu */}
          <div className="flex-1 overflow-y-auto py-3 px-2">
            {visibleItems.map((group) => {
              // Item avulso (ex.: "Início")
              if (!group.group && !group.children) {
                return (
                  <NavLink
                    key={group.path}
                    to={group.path}
                    end
                    title={group.label}
                    className={({ isActive }: { isActive: boolean }) => {
                      const base =
                        'flex items-center gap-3 rounded-ui-lg px-3 py-3 text-sm transition-colors';
                      const active =
                        'bg-ui-sidebar-active-bg/12 text-ui-sidebar-active-text font-medium';
                      const inactive =
                        'text-ui-sidebar-text hover:bg-ui-sidebar-active-bg/8 hover:text-ui-text';
                      const collapsed = mode === 'collapsed' ? 'justify-center px-2' : '';
                      return `${base} ${isActive ? active : inactive} ${collapsed}`;
                    }}
                    onClick={() => {
                      if (mode === 'drawer') setIsDrawerOpen(false);
                    }}
                  >
                    <span className="w-6 text-center shrink-0 opacity-90">
                      <SidebarIcon name={group.icon ?? 'Home'} />
                    </span>
                    {mode !== 'collapsed' && (
                      <span className="truncate">{group.label}</span>
                    )}
                  </NavLink>
                );
              }

              if (group.group) {
                return (
                  <div key={group.group} className="mb-4">
                    {mode !== 'collapsed' && (
                      <div className="px-3 mb-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ui-sidebar-text opacity-70">
                          {group.group}
                        </span>
                      </div>
                    )}
                    {group.children?.map((child) => {
                      const pfnrBadge = child.badge === 'pfnr' && pfnrTotal != null && pfnrTotal > 0 ? (
                        <Badge variant="danger" className="ml-auto text-[10px]">{pfnrTotal}</Badge>
                      ) : null;
                      const aPagarBadge = child.badge === 'a_pagar' && aPagarTotal != null && aPagarTotal > 0 ? (
                        <Badge variant="warning" className="ml-auto text-[10px]">
                          {aPagarTotal}
                        </Badge>
                      ) : null;
                      return (
                        <NavLink
                          key={child.path}
                          to={child.path}
                          end={child.path === '/v2'}
                          title={child.label}
                          className={({ isActive }: { isActive: boolean }) => {
                            const base =
                              'flex items-center gap-3 rounded-ui-lg px-3 py-3 text-sm transition-colors';
                            const active =
                              'bg-ui-sidebar-active-bg/12 text-ui-sidebar-active-text font-medium';
                            const inactive =
                              'text-ui-sidebar-text hover:bg-ui-sidebar-active-bg/8 hover:text-ui-text';
                            const collapsed =
                              mode === 'collapsed' ? 'justify-center px-2' : '';
                            return `${base} ${isActive ? active : inactive} ${collapsed}`;
                          }}
                          onClick={() => {
                            if (mode === 'drawer') setIsDrawerOpen(false);
                          }}
                        >
                          <span className="w-6 text-center shrink-0 opacity-90">
                            <SidebarIcon name={child.icon ?? 'Home'} />
                          </span>
                          {mode !== 'collapsed' && (
                            <>
                              <span className="truncate">{child.label}</span>
                              {pfnrBadge}
                              {aPagarBadge}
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
            <div className="p-3 border-t border-ui-sidebar-border">
              <IconButton
                ariaLabel={mode === 'expanded' ? 'Ocultar menu' : 'Exibir menu'}
                variant="default"
                onClick={toggleMode}
                className="w-full text-[10px] text-ui-sidebar-text hover:text-ui-sidebar-active-text"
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
