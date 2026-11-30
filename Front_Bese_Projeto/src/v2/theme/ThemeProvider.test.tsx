import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, useTheme } from './ThemeProvider';

function ThemeProbe() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      {theme}
    </button>
  );
}

function renderProvider() {
  return render(
    <ThemeProvider>
      <div className="ui-v2">
        <ThemeProbe />
      </div>
    </ThemeProvider>
  );
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-ui-theme');
    document.documentElement.classList.remove('theme-light');
  });

  it('aplica o tema salvo antes da primeira pintura (sem flash)', () => {
    localStorage.setItem('ui-v2:theme', 'dark');

    const { container } = renderProvider();

    expect(container.querySelector('.ui-v2')).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement).toHaveAttribute('data-ui-theme', 'dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(screen.getByRole('button')).toHaveTextContent('dark');
  });

  it('alterna o tema no documento e no .ui-v2 sem deixar theme-light no html', async () => {
    renderProvider();

    const probe = screen.getByRole('button');
    expect(probe).toHaveTextContent('light');

    await userEvent.click(probe);

    expect(probe).toHaveTextContent('dark');
    expect(document.documentElement).toHaveAttribute('data-ui-theme', 'dark');
    expect(document.documentElement).not.toHaveClass('theme-light');
    expect(localStorage.getItem('ui-v2:theme')).toBe('dark');
  });
});
