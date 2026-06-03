/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          DEFAULT: '#007B6E',
          dark: '#005A50',
          light: '#00A896'
        },
        navy: '#0D2B3E',
        gold: '#E8A020',
        brand: {
          red: '#C0392B',
          rat: '#8B4513',
          mosquito: '#1976D2',
          success: '#2E7D32',
          bg: '#F2F5F4',
          border: '#D0DDD8',
          text: '#1A2E28',
          muted: '#5A7068'
        }
      },
      fontFamily: {
        heading: ['Syne', 'system-ui', 'sans-serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        card: '14px',
        btn: '10px',
        input: '8px'
      },
      boxShadow: {
        card: '0 2px 8px rgba(0,0,0,0.04)'
      }
    }
  },
  plugins: []
}
