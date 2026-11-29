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
          'danger-soft': 'rgb(var(--ui-danger-soft) / <alpha-value>)',
          info: 'rgb(var(--ui-info) / <alpha-value>)',
          'info-soft': 'rgb(var(--ui-info-soft) / <alpha-value>)',
          ring: 'rgb(var(--ui-ring) / <alpha-value>)',
          link: 'rgb(var(--ui-link) / <alpha-value>)',
          overlay: 'rgb(var(--ui-overlay) / <alpha-value>)',
          'danger-solid': 'rgb(var(--ui-danger-solid) / <alpha-value>)',
          'on-danger': 'rgb(var(--ui-on-danger) / <alpha-value>)',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        'ui-sm': '6px',
        'ui-md': '8px',
        'ui-lg': '12px',
      },
      boxShadow: {
        'ui-sm': '0 1px 2px 0 rgb(var(--ui-border-strong) / 0.5)',
        'ui-md': '0 4px 6px -1px rgb(var(--ui-border-strong) / 0.4), 0 2px 4px -2px rgb(var(--ui-border-strong) / 0.3)',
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
