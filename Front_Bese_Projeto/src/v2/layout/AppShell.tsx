import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { ErrorBoundary } from '../components/ErrorBoundary';

/** Shell da v2: Sidebar + Topbar + conteúdo das rotas.
 * O ErrorBoundary evita tela branca quando uma tela v2 lança erro de render.
 */
export function AppShell() {
  return (
    <div className="ui-app-bg flex h-screen bg-ui-bg text-ui-text">
      {/* Sidebar */}
      <Sidebar />

      {/* Conteúdo principal */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar />

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1500px] p-4 lg:p-8">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppShell;
