/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0C0B0E',
        panel: '#131217',
        panelHover: '#1A1821',
        hairline: '#24212C',
        copper: '#E07A5F',
        amethyst: '#A78BFA',
        sage: '#34D399',
        amberWarm: '#F59E0B',
        crimson: '#F43F5E',
      },
      fontFamily: {
        sans: ['Inter', 'Geist', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
}
