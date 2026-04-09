import type { Config } from 'tailwindcss'

export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        anomaly: {
          50:  '#f0f4ff',
          100: '#e0e9ff',
          200: '#c1d3ff',
          300: '#93aeff',
          400: '#6480ff',
          500: '#4a5fff',
          600: '#3340f5',
          700: '#2a32e1',
          800: '#252ab6',
          900: '#242990',
          950: '#161857',
        },
        surface: {
          DEFAULT: '#0d0d14',
          50:  '#1a1a2e',
          100: '#16213e',
          200: '#0f3460',
          card: 'rgba(255,255,255,0.04)',
          glass: 'rgba(255,255,255,0.08)',
        },
        accent: {
          purple: '#8B5CF6',
          blue:   '#3B82F6',
          cyan:   '#06B6D4',
          pink:   '#EC4899',
          green:  '#10B981',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'fade-in':    'fadeIn 0.2s ease-out',
        'slide-up':   'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.25s ease-out',
        'pulse-soft': 'pulseSoft 2s infinite',
        'spin-slow':  'spin 3s linear infinite',
        'bounce-sm':  'bounceSm 1s infinite',
      },
      keyframes: {
        fadeIn:    { from: { opacity: '0' },                to: { opacity: '1' } },
        slideUp:   { from: { transform: 'translateY(8px)', opacity: '0' }, to: { transform: 'translateY(0)',   opacity: '1' } },
        slideDown: { from: { transform: 'translateY(-8px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        pulseSoft: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.6' } },
        bounceSm:  { '0%, 100%': { transform: 'translateY(-2px)' }, '50%': { transform: 'translateY(0)' } },
      },
      boxShadow: {
        'glow':       '0 0 20px rgba(99, 128, 255, 0.3)',
        'glow-lg':    '0 0 40px rgba(99, 128, 255, 0.4)',
        'inner-glow': 'inset 0 0 20px rgba(99, 128, 255, 0.1)',
        'card':       '0 4px 24px rgba(0,0,0,0.4)',
        'card-hover': '0 8px 40px rgba(0,0,0,0.6)',
      },
      backgroundImage: {
        'gradient-radial':    'radial-gradient(var(--tw-gradient-stops))',
        'gradient-anomaly':   'linear-gradient(135deg, #4a5fff 0%, #8B5CF6 50%, #EC4899 100%)',
        'gradient-dark':      'linear-gradient(180deg, #0d0d14 0%, #1a1a2e 100%)',
      }
    },
  },
  plugins: [],
} satisfies Config
