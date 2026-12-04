/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
        accent: {
          50: '#fdf4ff',
          100: '#fae8ff',
          200: '#f5d0fe',
          300: '#f0abfc',
          400: '#e879f9',
          500: '#d946ef',
          600: '#c026d3',
          700: '#a21caf',
          800: '#86198f',
          900: '#701a75',
        }
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'sans-serif'],
        brand: ['MergerOne', 'sans-serif'],
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      keyframes: {
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(0.96)' }, to: { opacity: '1', transform: 'scale(1)' } },
        'toast-in': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'fade-up': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        float: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        drift: { from: { transform: 'translate(0, 0) scale(1)' }, to: { transform: 'translate(120px, 60px) scale(1.2)' } },
        'drift-reverse': { from: { transform: 'translate(0, 0) scale(1.1)' }, to: { transform: 'translate(-120px, 40px) scale(0.9)' } },
        'word-cycle': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '15%, 85%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(-8px)' },
        },
        'pop-in': { from: { opacity: '0', transform: 'translateY(16px) scale(0.6)' }, to: { opacity: '1', transform: 'translateY(0) scale(1)' } },
        shimmer: { from: { backgroundPosition: '0% 50%' }, to: { backgroundPosition: '200% 50%' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        orbit: { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } },
        'orbit-reverse': { from: { transform: 'rotate(360deg)' }, to: { transform: 'rotate(0deg)' } },
        scan: { from: { transform: 'translateY(0)' }, to: { transform: 'translateY(100%)' } },
        'pop-loop': {
          '0%, 20%': { opacity: '0', transform: 'scale(0)' },
          '30%, 80%': { opacity: '1', transform: 'scale(1)' },
          '90%, 100%': { opacity: '0', transform: 'scale(0)' },
        },
      },
      animation: {
        fade: 'fade 200ms ease-out',
        'scale-in': 'scale-in 200ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'toast-in': 'toast-in 250ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'fade-up': 'fade-up 600ms cubic-bezier(0.22, 1, 0.36, 1) both',
        float: 'float 3.5s ease-in-out infinite',
        drift: 'drift 12s ease-in-out infinite alternate',
        'drift-reverse': 'drift-reverse 14s ease-in-out infinite alternate',
        'word-cycle': 'word-cycle 2s ease-in-out both',
        'pop-in': 'pop-in 500ms cubic-bezier(0.34, 1.56, 0.64, 1) backwards',
        shimmer: 'shimmer 6s linear infinite',
        marquee: 'marquee 40s linear infinite',
        orbit: 'orbit 24s linear infinite',
        'orbit-reverse': 'orbit-reverse 24s linear infinite',
        scan: 'scan 2s ease-in-out infinite alternate',
        'pop-loop': 'pop-loop 3s cubic-bezier(0.34, 1.56, 0.64, 1) infinite',
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'soft-lg': '0 10px 25px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      },
    },
  },
  plugins: [],
}

