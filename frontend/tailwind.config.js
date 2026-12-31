/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        espresso: '#1A0C12',
        rust: '#6D261F',
        brand: {
          DEFAULT: '#F15A3A',
          peach: '#FF9B77',
          cream: '#FFE2D2',
        },
      },
      fontFamily: {
        sans: ['"Helvetica Neue"', '-apple-system', 'BlinkMacSystemFont', '"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
}
