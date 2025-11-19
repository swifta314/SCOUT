import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Primary Navy
        navy: {
          50: '#f0f5f9',
          100: '#d9e7f1',
          200: '#b3cfe3',
          300: '#8db7d5',
          400: '#679fc7',
          500: '#4187b9',
          600: '#1b6fab',
          700: '#14508a',
          800: '#0e3868',
          900: '#0A1F44', // Primary
          950: '#061629',
        },
        // Accent Orange
        orange: {
          50: '#fff4ed',
          100: '#ffe4d1',
          200: '#ffc8a3',
          300: '#ffa775',
          400: '#ff8647',
          500: '#FF6B35', // Accent
          600: '#e6522a',
          700: '#b83d1f',
          800: '#8a2e17',
          900: '#5c1f0f',
        },
        // Data Highlight Cyan
        cyan: {
          50: '#e6f9ff',
          100: '#b3f0ff',
          200: '#80e7ff',
          300: '#4dddff',
          400: '#1ad4ff',
          500: '#00D9FF', // Data highlight
          600: '#00c2e6',
          700: '#009ab3',
          800: '#007380',
          900: '#004d54',
        },
        // Success Green
        success: {
          50: '#e6faf4',
          100: '#b3f2df',
          200: '#80eaca',
          300: '#4de2b5',
          400: '#1adaa0',
          500: '#00C48C', // Success
          600: '#00b07d',
          700: '#008a62',
          800: '#006547',
          900: '#00402c',
        },
        // Background
        background: '#F8FAFB',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      animation: {
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
export default config
