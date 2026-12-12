/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Legacy names bridge existing components to the GOV.BM action tokens.
        teal: {
          DEFAULT: '#991B1B',
          dark: '#7F1D1D',
          light: '#2663EB'
        },
        navy: '#0F172A',
        gold: '#D97706',
        brand: {
          chrome: '#0A0A0A',
          link: '#2663EB',
          red: '#E11D48',
          rat: '#8B4513',
          mosquito: '#1976D2',
          success: '#2E7D32',
          bg: '#F8FAFC',
          border: '#E2E8F0',
          text: '#334155',
          muted: '#475569'
        }
      },
      fontFamily: {
        heading: ['Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        card: '16px',
        btn: '12px',
        input: '8px'
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.05)'
      }
    }
  },
  plugins: []
}
