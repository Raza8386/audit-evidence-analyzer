/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        risk: {
          critical: '#DC2626',
          high: '#EA580C',
          medium: '#D97706',
          low: '#2563EB',
          info: '#6B7280',
        },
        assessment: {
          effective: '#16A34A',
          partial: '#CA8A04',
          ineffective: '#DC2626',
        },
      },
    },
  },
  plugins: [],
}
