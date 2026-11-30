/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'military': {
          950: '#0e1410',
          900: '#131a14',
          800: '#161d17',
          700: '#1a2218',
          600: '#212b23',
        },
        ui: {
          bg: 'rgb(var(--ui-bg) / <alpha-value>)',
          surface: 'rgb(var(--ui-surface) / <alpha-value>)',
          'surface-2': 'rgb(var(--ui-surface-2) / <alpha-value>)',
          border: 'rgb(var(--ui-border) / <alpha-value>)',
          'border-strong': 'rgb(var(--ui-border-strong) / <alpha-value>)',
          text: 'rgb(var(--ui-text) / <alpha-value>)',
          muted: 'rgb(var(--ui-muted) / <alpha-value>)',
          primary: 'rgb(var(--ui-primary) / <alpha-value>)',
          'primary-hover': 'rgb(var(--ui-primary-hover) / <alpha-value>)',
          'on-primary': 'rgb(var(--ui-on-primary) / <alpha-value>)',
          'primary-soft': 'rgb(var(--ui-primary-soft) / <alpha-value>)',
          'primary-soft-text': 'rgb(var(--ui-primary-soft-text) / <alpha-value>)',
          success: 'rgb(var(--ui-success) / <alpha-value>)',
          'success-soft': 'rgb(var(--ui-success-soft) / <alpha-value>)',
          warning: 'rgb(var(--ui-warning) / <alpha-value>)',
          'warning-soft': 'rgb(var(--ui-warning-soft) / <alpha-value>)',
          danger: 'rgb(var(--ui-danger) / <alpha-value>)',
          'danger-hover': 'rgb(var(--ui-danger-hover) / <alpha-value>)',
          'danger-soft': 'rgb(var(--ui-danger-soft) / <alpha-value>)',
          info: 'rgb(var(--ui-info) / <alpha-value>)',
          'info-soft': 'rgb(var(--ui-info-soft) / <alpha-value>)',
          ring: 'rgb(var(--ui-ring) / <alpha-value>)',
          link: 'rgb(var(--ui-link) / <alpha-value>)',
          overlay: 'rgb(var(--ui-overlay) / <alpha-value>)',
          'danger-solid': 'rgb(var(--ui-danger-solid) / <alpha-value>)',
          'on-danger': 'rgb(var(--ui-on-danger) / <alpha-value>)',
          // Camadas de UI (T-30): triplets puros para suportar <alpha-value>
          'sidebar-bg': 'rgb(var(--ui-sidebar-bg) / <alpha-value>)',
          'sidebar-border': 'rgb(var(--ui-sidebar-border) / <alpha-value>)',
          'sidebar-text': 'rgb(var(--ui-sidebar-text) / <alpha-value>)',
          'sidebar-active-bg': 'rgb(var(--ui-sidebar-active-bg) / <alpha-value>)',
          'sidebar-active-text': 'rgb(var(--ui-sidebar-active-text) / <alpha-value>)',
          'sidebar-icon': 'rgb(var(--ui-sidebar-icon) / <alpha-value>)',
          'topbar-bg': 'rgb(var(--ui-topbar-bg) / <alpha-value>)',
          'topbar-border': 'rgb(var(--ui-topbar-border) / <alpha-value>)',
          'input-bg': 'rgb(var(--ui-input-bg) / <alpha-value>)',
          'input-border': 'rgb(var(--ui-input-border) / <alpha-value>)',
          'input-border-hover': 'rgb(var(--ui-input-border-hover) / <alpha-value>)',
          'input-focus-ring': 'rgb(var(--ui-input-focus-ring) / <alpha-value>)',
          'table-header-bg': 'rgb(var(--ui-table-header-bg) / <alpha-value>)',
          'table-row-hover': 'rgb(var(--ui-table-row-hover) / <alpha-value>)',
          'table-zebra': 'rgb(var(--ui-table-zebra) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        'ui-sm': '6px',
        'ui-md': '9px',
        'ui-lg': '14px',
        'ui-xl': '18px',
      },
      boxShadow: {
        'ui-sm':
          '0 1px 2px 0 rgb(15 23 42 / 0.05), 0 1px 3px 0 rgb(15 23 42 / 0.04)',
        'ui-md':
          '0 4px 12px -2px rgb(15 23 42 / 0.10), 0 2px 6px -2px rgb(15 23 42 / 0.06)',
        'ui-lg':
          '0 12px 32px -8px rgb(15 23 42 / 0.18), 0 4px 12px -4px rgb(15 23 42 / 0.08)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
