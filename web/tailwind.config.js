/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        app: {
          bg: 'rgb(var(--bg) / <alpha-value>)',
          surface: 'rgb(var(--surface) / <alpha-value>)',
          subtle: 'rgb(var(--surface-alt) / <alpha-value>)',
          ink: 'rgb(var(--ink) / <alpha-value>)',
          muted: 'rgb(var(--muted) / <alpha-value>)',
          line: 'var(--c-line)',
          'line-strong': 'var(--c-line-strong)',
          accent: 'rgb(var(--accent) / <alpha-value>)',
          'accent-ink': 'rgb(var(--accent-ink) / <alpha-value>)',
          'accent-soft': 'var(--c-accent-soft)',
          success: 'rgb(var(--success) / <alpha-value>)',
          'success-ink': 'rgb(var(--success-ink) / <alpha-value>)',
          'success-soft': 'var(--c-success-soft)',
          danger: 'rgb(var(--danger) / <alpha-value>)',
          'danger-soft': 'var(--c-danger-soft)',
          warn: 'rgb(var(--warn) / <alpha-value>)',
          'warn-soft': 'var(--c-warn-soft)',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"PingFang TC"',
          '"Noto Sans TC"',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '20px',
        panel: '14px',
        control: '12px',
      },
      boxShadow: {
        ios: 'var(--shadow-card)',
        'ios-sm': 'var(--shadow-sm)',
      },
    },
  },
  plugins: [],
};
