import {
  createContext,
  useContext,
  useCallback,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';

type Theme = 'light' | 'dark';

const THEME_KEY = 'ui-v2:theme';
const HTML_THEME_CLASS = 'theme-light';
const HTML_THEME_ATTR = 'data-ui-theme';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/** Lê o tema salvo de forma síncrona para evitar flash na primeira pintura. */
function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === 'dark' || stored === 'light' ? stored : 'light';
  } catch {
    return 'light';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Tema inicial: claro por padrão (D-05), sem seguir prefers-color-scheme
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);

  // useLayoutEffect: aplica antes da pintura, então a troca não "pisca".
  useLayoutEffect(() => {
    const html = document.documentElement;
    const root = document.querySelector('.ui-v2');

    // Remove theme-light do <html> (mitigação colisão CSS, §3.3)
    html.classList.remove(HTML_THEME_CLASS);

    // Marca o documento inteiro: background do overscroll + controles nativos
    html.setAttribute(HTML_THEME_ATTR, theme);
    html.style.colorScheme = theme;

    // Define data-theme no elemento raiz .ui-v2 (não no <html>)
    if (root) {
      root.setAttribute('data-theme', theme);
    }

    return () => {
      html.removeAttribute(HTML_THEME_ATTR);
      html.style.colorScheme = '';
      if (root) {
        root.removeAttribute('data-theme');
      }
    };
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* armazenamento indisponível: mantém só o estado em memória */
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev: Theme) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* armazenamento indisponível: mantém só o estado em memória */
      }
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
