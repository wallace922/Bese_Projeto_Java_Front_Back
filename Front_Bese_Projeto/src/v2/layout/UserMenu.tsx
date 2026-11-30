import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';


/** Menu do usuário: nome, perfil, "Interface anterior", "Sair". */
export function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleVersionToggle = () => {
    const current = localStorage.getItem('ui:version');
    localStorage.setItem('ui:version', current === 'v2' ? 'v1' : 'v2');
    window.location.reload();
  };

  return (
    <div className="relative inline-flex items-center gap-3">
      <div className="flex items-center gap-2">
        <div className="text-left hidden sm:block">
          <p className="text-sm font-medium text-ui-text">{user?.name ?? 'Usuário'}</p>
          <p className="text-xs text-ui-muted">{user?.role}</p>
        </div>
        <button
          onClick={() => setMenuOpen((prev) => !prev)}
          className="w-8 h-8 rounded-full bg-ui-surface-2 border border-ui-border flex items-center justify-center text-ui-text hover:bg-ui-surface focus-visible:ring-2 focus-visible:ring-ui-ring"
          aria-label="Menu do usuário"
          aria-expanded={menuOpen}
        >
          {user?.name?.charAt(0) ?? '?'}
        </button>
      </div>

      {menuOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-ui-surface border border-ui-border rounded-ui-lg shadow-ui-md z-50 flex flex-col">
          <div className="px-4 py-2 border-b border-ui-border">
            <p className="text-xs text-ui-muted uppercase tracking-wider">Preferência</p>
            <button
              onClick={() => {
                handleVersionToggle();
                setMenuOpen(false);
              }}
              className="w-full text-left text-sm text-ui-primary hover:bg-ui-surface-2 transition-colors"
            >
              {localStorage.getItem('ui:version') === 'v1' ? 'Usar Interface v2' : 'Interface anterior (v1)'}
            </button>
          </div>
          <div className="px-4 py-2 border-b border-ui-border">
            <button
              onClick={() => {
                setMenuOpen(false);
                handleLogout();
              }}
              className="w-full text-left text-sm text-ui-danger hover:bg-ui-danger-soft transition-colors"
            >
              Sair
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserMenu;
