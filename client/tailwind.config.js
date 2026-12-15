/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#020617', // slate-950
        surface: '#18181b', // zinc-900
        primary: '#0d9488', // teal-600 (Operations)
        primaryFocus: '#14b8a6', // teal-500
        success: '#059669', // emerald-600 (Resolved)
        ai: '#6366f1', // indigo-500 (AI Components)
        danger: '#e11d48', // rose-600 (Alerts)
        warning: '#d97706', // amber-600
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: 1, textShadow: '0 0 10px rgba(13, 148, 136, 0.5)' },
          '50%': { opacity: .5, textShadow: '0 0 20px rgba(13, 148, 136, 0.8)' },
        }
      }
    },
  },
  plugins: [],
}
