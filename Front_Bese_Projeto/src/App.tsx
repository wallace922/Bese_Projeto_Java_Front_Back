import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import ToastViewport from './v2/components/ToastViewport';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import V2App from './v2/V2App';

/** Rotas legadas da v1 — redirecionam para a tela equivalente da v2. */
const LEGACY_REDIRECTS: Array<[string, string]> = [
  ['/cadastro', '/notas'],
  ['/busca', '/notas'],
  ['/pfnr', '/pendencias'],
  ['/admin', '/usuarios'],
];

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Rota pública */}
            <Route path="/login" element={<Login />} />

            {/* Redirecionamentos de rotas antigas da v1 */}
            {LEGACY_REDIRECTS.map(([from, to]) => (
              <Route
                key={from}
                path={from}
                element={
                  <PrivateRoute>
                    <Navigate to={to} replace />
                  </PrivateRoute>
                }
              />
            ))}

            {/* A v2 é a única interface — montada na raiz, protegida por login */}
            <Route
              path="*"
              element={
                <PrivateRoute>
                  <V2App />
                </PrivateRoute>
              }
            />
          </Routes>
          <ToastViewport />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
