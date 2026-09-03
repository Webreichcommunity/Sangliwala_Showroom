/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        app: {
          background: '#F5F5F7',
          text: '#18181B',
          muted: '#71717A',
          border: '#E4E4E7',
          red: '#E11D2E',
          darkRed: '#B91C1C',
          success: '#16A34A',
          warning: '#F59E0B',
          error: '#DC2626',
        },
      },
      boxShadow: {
        glass: '0 8px 30px rgba(0,0,0,.05)',
      },
    },
  },
  plugins: [],
}
