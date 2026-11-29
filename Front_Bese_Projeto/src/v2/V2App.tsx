import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './theme/ThemeProvider';

/** Placeholder para telas da v2 ainda não implementadas (Fase 4). */
const V2Placeholder = lazy(() =>
  import('./pages/_placeholder').then((mod) => ({ default: mod.V2Placeholder }))
);

/** Roteador da Interface v2. Carregado via React.lazy pelo App.tsx apenas
 * quando VITE_UI_V2=true, para que a v1 não pague custo de bundle. */
export default function V2App() {
  return (
    <ThemeProvider>
      <Routes>
        {/* Página inicial da v2 (D-14) */}
        <Route path="/" element={<V2Placeholder title="Início" />} />

        {/* OPERAÇÃO */}
        <Route path="/vinculos" element={<V2Placeholder title="Vínculos" />} />
        <Route path="/pendencias" element={<V2Placeholder title="Pendências PF (PFNR)" />} />
        <Route path="/notas" element={<V2Placeholder title="Notas de Pagamento" />} />

        {/* RELATÓRIOS */}
        <Route path="/relatorios/darf" element={<V2Placeholder title="DARF Mensal" />} />

        {/* CADASTROS */}
        <Route path="/empresas" element={<V2Placeholder title="Empresas" />} />
        <Route path="/empenhos" element={<V2Placeholder title="Empenhos" />} />
        <Route path="/planejamentos" element={<V2Placeholder title="Planejamento Financeiro" />} />
        <Route path="/regras-imposto" element={<V2Placeholder title="Regras de Imposto" />} />

        {/* ADMINISTRAÇÃO (role ADMIN) */}
        <Route path="/usuarios" element={<V2Placeholder title="Usuários" />} />

        {/* Catálogo de componentes (dev only) */}
        <Route path="/_catalogo" element={<V2Placeholder title="Catálogo" />} />

        {/* Fallback da v2 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ThemeProvider>
  );
}
