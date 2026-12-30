/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        plum: '#302B46',
        mutedPlum: '#777087',
        peach: {
          DEFAULT: '#FFD5C2',
          soft: '#FFF1EA',
          text: '#7C3A20',
        },
        blush: {
          DEFAULT: '#F4BBD0',
          soft: '#FDF0F5',
          text: '#7D2949',
        },
        lavender: {
          DEFAULT: '#DCCCF5',
          soft: '#F4EFFC',
          text: '#4A317A',
        },
        powder: {
          DEFAULT: '#D8E5FA',
          soft: '#EFF5FD',
          text: '#254A7C',
        },
        mint: {
          DEFAULT: '#CDEBDD',
          soft: '#EEF8F3',
          text: '#1E5640',
        },
        pastelBorder: '#EAE4F2',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 4px 20px -6px rgba(48, 43, 70, 0.08), 0 1px 3px rgba(48, 43, 70, 0.04)',
        elevated: '0 16px 38px -12px rgba(48, 43, 70, 0.16), 0 4px 12px rgba(48, 43, 70, 0.06)',
      },
    },
  },
  plugins: [],
}
