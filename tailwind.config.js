/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        void: '#07070f',
        felt: '#0d0d1a',
        rim: '#1a1a2e',
        neon: '#00ff88',
        electric: '#00d4ff',
        plasma: '#c026d3',
        gold: '#fbbf24',
        danger: '#ff4444',
      },
      fontFamily: {
        casino: ['Georgia', 'serif'],
      },
      boxShadow: {
        neon: '0 0 20px rgba(0, 255, 136, 0.4)',
        electric: '0 0 20px rgba(0, 212, 255, 0.4)',
        plasma: '0 0 20px rgba(192, 38, 211, 0.4)',
        gold: '0 0 20px rgba(251, 191, 36, 0.4)',
      },
      animation: {
        spin1: 'spin 0.1s linear infinite',
        shimmer: 'shimmer 2s linear infinite',
        pulse2: 'pulse 1s ease-in-out infinite',
        dealCard: 'dealCard 0.3s ease-out',
        flipCard: 'flipCard 0.4s ease-out',
        bounceIn: 'bounceIn 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        dealCard: {
          '0%': { opacity: 0, transform: 'translateY(-40px) scale(0.8)' },
          '100%': { opacity: 1, transform: 'translateY(0) scale(1)' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.3)', opacity: 0 },
          '50%': { transform: 'scale(1.1)' },
          '70%': { transform: 'scale(0.9)' },
          '100%': { transform: 'scale(1)', opacity: 1 },
        },
      },
    },
  },
  plugins: [],
}
