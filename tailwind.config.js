/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Manrope Variable"', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { DEFAULT: 'var(--brand)', soft: 'var(--brand-soft)', ink: 'var(--brand-ink)' },
        band: 'var(--band)',
        page: 'var(--page)',
        warn: 'var(--warn)',
        cta: 'var(--cta)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        line: 'var(--line)',
      },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem' },
      boxShadow: { card: '0 1px 2px rgba(20,20,40,.06), 0 4px 16px rgba(20,20,40,.06)' },
    },
  },
  plugins: [],
}
