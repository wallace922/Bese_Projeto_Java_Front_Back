import { lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import AdminRoute from '../components/AdminRoute';
import './styles/ui-v2.css';
import { ThemeProvider } from './theme/ThemeProvider';
import { AppShell } from './layout/AppShell';
import InicioV2 from './pages/InicioV2';
import NotFoundV2 from './pages/NotFoundV2';
import Empresas from './features/empresas/Empresas';
import Empenhos from './features/empenhos/Empenhos';
import Planejamentos from './features/planejamentos/Planejamentos';
import Pendencias from './features/pendencias/Pendencias';
import Vinculos from './features/vinculos/Vinculos';
import RegrasImpostos from './features/regras-imposto/RegrasImpostos';
import Darf from './features/darf/Darf';
import Usuarios from './features/usuarios/Usuarios';
import Notas from './features/notas/Notas';

/** Placeholder para telas da v2 ainda não implementadas (Fase 4). */
const V2Placeholder = lazy(() =>
  import('./pages/_placeholder').then((mod) => ({ default: mod.V2Placeholder }))
);

/** Roteador da aplicação (v2 na raiz). O App.tsx monta este componente em `*`,
 * então as rotas internas são relativas à raiz (`/`, `/notas`, ...). */
export default function V2App() {
  return (
    <ThemeProvider>
      {/* Raiz dos tokens ui-*: o CSS e o ThemeProvider dependem de .ui-v2. */}
      <div className="ui-v2">
        <Routes>
          <Route element={<AppShell />}>
            {/* Página inicial da v2 (D-14) */}
            <Route index element={<InicioV2 />} />

            {/* OPERAÇÃO */}
            <Route path="vinculos" element={<Vinculos />} />
            <Route path="pendencias" element={<Pendencias />} />
            <Route path="notas" element={<Notas />} />
            {/* D-13: deep links da busca global (/busca?abrir=nº-ano) */}
            <Route path="busca" element={<Notas />} />

            {/* RELATÓRIOS */}
            <Route path="relatorios/darf" element={<Darf />} />

            {/* CADASTROS */}
            <Route path="empresas" element={<Empresas />} />
            <Route path="empenhos" element={<Empenhos />} />
            <Route path="planejamentos" element={<Planejamentos />} />
            <Route path="regras-imposto" element={<RegrasImpostos />} />

            {/* ADMINISTRAÇÃO (role ADMIN — mesma proteção da antiga rota /admin) */}
            <Route
              path="usuarios"
              element={
                <AdminRoute>
                  <Usuarios />
                </AdminRoute>
              }
            />

            {/* Catálogo de componentes (dev only) */}
            <Route path="_catalogo" element={<V2Placeholder title="Catálogo" />} />

            {/* Fallback 404 da v2 */}
            <Route path="*" element={<NotFoundV2 />} />
          </Route>
        </Routes>
      </div>
    </ThemeProvider>
  );
}
