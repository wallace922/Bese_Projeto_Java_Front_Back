import { createContext, useContext, useCallback, useEffect, useState, type ReactNode } from 'react';

type Theme = 'light' | 'dark';

const THEME_KEY = 'ui-v2:theme';
const HTML_THEME_CLASS = 'theme-light';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Tema inicial: claro por padrão (D-05), sem seguir prefers-color-scheme
  const [theme, setThemeState] = useState<Theme>('light');

  // Persistência e leitura do localStorage
  useEffect(() => {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') {
      setThemeState(stored);
    }
  }, []);

  // Aplica o tema ao DOM: data-theme no .ui-v2 e gerencia html.theme-light
  useEffect(() => {
    const html = document.documentElement;
    const root = document.querySelector('.ui-v2');

    // Remove theme-light do <html> ao montar (mitigação colisão CSS, §3.3)
    html.classList.remove(HTML_THEME_CLASS);

    // Define data-theme no elemento raiz .ui-v2 (não no <html>)
    if (root) {
      root.setAttribute('data-theme', theme);
    }

    // Restaura o estado anterior de html.theme-light ao desmontar
    return () => {
      if (root) {
        root.removeAttribute('data-theme');
      }
    };
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    localStorage.setItem(THEME_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev: Theme) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem(THEME_KEY, next);
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme deve ser usado dentro de ThemeProvider');
  return ctx;
}
