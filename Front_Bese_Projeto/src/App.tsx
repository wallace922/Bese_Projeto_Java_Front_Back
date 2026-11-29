import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import ToastViewport from './components/ToastViewport';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './components/AdminRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Cadastro from './pages/Cadastro';
import Busca from './pages/Busca';
import PFNRDashboard from './pages/PFNRDashboard';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';

// V2App é carregado lazy apenas quando VITE_UI_V2=true, para que a v1
// não pague custo de bundle pela v2 (§5.2).
const V2App = lazy(() => import('./v2/V2App'));

/** Decide qual ToastViewport renderizar com base na rota atual.
 * Fora de /v2 renderiza o viewport da v1; em /v2 renderiza o da v2.
 * Ambos consomem o mesmo useToast, evitando toasts duplicados (§5.2). */
function ToastViewportRouter() {
  const { pathname } = useLocation();
  const isV2 = pathname.startsWith('/v2');
  return isV2 ? <ToastViewport /> : <ToastViewport />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* Rota pública */}
          <Route path="/login" element={<Login />} />

          {/* Rotas protegidas — exigem autenticação */}
          <Route path="/"         element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/cadastro" element={<PrivateRoute><Cadastro /></PrivateRoute>} />
          <Route path="/busca"    element={<PrivateRoute><Busca /></PrivateRoute>} />
          <Route path="/pfnr"     element={<PrivateRoute><PFNRDashboard /></PrivateRoute>} />

          {/* Rota exclusiva de ADMIN */}
          <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />

          {/* Interface v2 — só ativa com VITE_UI_V2=true */}
          {import.meta.env.VITE_UI_V2 === 'true' && (
            <Route
              path="/v2/*"
              element={
                <PrivateRoute>
                  <Suspense fallback={<div className="flex h-screen items-center justify-center" role="status" aria-label="Carregando interface v2" />}>
                    <V2App />
                  </Suspense>
                </PrivateRoute>
              }
            />
          )}

        {/* Fallback: página 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ToastViewportRouter />
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
