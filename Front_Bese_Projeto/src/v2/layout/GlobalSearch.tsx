import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '../components/Input';

/** Busca global (Ctrl/⌘+K ou /). Dispara só ao pressionar Enter. */
export function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      setFocused(false);
      return;
    }
    // Navega com a consulta (o parseSearchQuery será consumido pelas telas)
    navigate(`/busca?q=${encodeURIComponent(q)}`, { replace: true });
    setFocused(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setFocused(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setFocused((prev) => !prev)}
        className="w-8 h-8 rounded-lg border border-ui-border bg-ui-surface flex items-center justify-center text-ui-text hover:bg-ui-surface-2 focus-visible:ring-2 focus-visible:ring-ui-ring"
        aria-label={focused ? 'Fechar busca global' : 'Abrir busca global (Ctrl+K)'}
      >
        🔍
      </button>

      {focused && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-ui-surface border border-ui-border rounded-lg shadow-ui-md z-50">
          <form onSubmit={handleSubmit} className="p-3">
            <Input
              label="Buscar (ex.: NP 123/2025, emp 45/2025, pf 10/2025)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full"
            />
            <p className="mt-1 text-[10px] text-ui-muted">
              Pressione Enter para buscar. Esc para fechar.
            </p>
          </form>
        </div>
      )}
    </div>
  );
}

export default GlobalSearch;
