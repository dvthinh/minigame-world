/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        arcade: {
          950: '#090d1a',
          900: '#0f1629',
          800: '#17203a',
          700: '#222f52',
          accent: '#6366f1',
          cyan: '#22d3ee',
          amber: '#fbbf24',
          emerald: '#34d399',
          rose: '#fb7185',
        },
      },
      boxShadow: {
        glow: '0 0 30px rgba(99, 102, 241, 0.25)',
        'glow-cyan': '0 0 25px rgba(34, 211, 238, 0.25)',
      },
    },
  },
  plugins: [],
};
