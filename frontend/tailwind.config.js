/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brandPurple: '#A855F7',
        brandDark: '#0D0D0D',
        brandCard: '#1A1A1A',
        brandGray: '#262626',
        brand: 'rgb(var(--brand-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
      },
      keyframes: {
        blob: {
          '0%, 100%': { transform: 'translate(0%, 0%) rotate(0deg) scale(1.1)' },
          '25%': { transform: 'translate(12%, -8%) rotate(30deg) scale(1.2)' },
          '50%': { transform: 'translate(-8%, 12%) rotate(-20deg) scale(0.95)' },
          '75%': { transform: 'translate(-12%, -8%) rotate(60deg) scale(1.15)' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        'slide-up-fade': {
          'from': { opacity: '0', transform: 'translateY(20px)' },
          'to': { opacity: '1', transform: 'translateY(0)' },
        },
        // NEW: animated gradient for hero headline
        'gradient-x': {
          '0%, 100%': { 'background-position': '0% 50%' },
          '50%': { 'background-position': '100% 50%' },
        },
        // NEW: floating aurora orbs
        'aurora-drift': {
          '0%, 100%': { transform: 'translate(0%, 0%) scale(1)' },
          '25%': { transform: 'translate(6%, -8%) scale(1.06)' },
          '50%': { transform: 'translate(-5%, 6%) scale(0.96)' },
          '75%': { transform: 'translate(-8%, -4%) scale(1.04)' },
        },
        'aurora-drift-2': {
          '0%, 100%': { transform: 'translate(0%, 0%) scale(1.05)' },
          '33%': { transform: 'translate(-7%, 9%) scale(0.94)' },
          '66%': { transform: 'translate(8%, -7%) scale(1.1)' },
        },
        // NEW: terminal typing cursor blink
        'caret-blink': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        // NEW: shimmer for dashboard card
        'shimmer': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        // NEW: float for dashboard preview
        'float': {
          '0%, 100%': { transform: 'perspective(1000px) rotateX(20deg) translateY(0px) scale(0.9)' },
          '50%': { transform: 'perspective(1000px) rotateX(20deg) translateY(-12px) scale(0.9)' },
        },
        // NEW: panel float for AuthView
        'panel-float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        // existing
        'blobDrift': {
          '0%, 100%': { transform: 'translate(0%, 0%) scale(1.1)' },
          '25%': { transform: 'translate(14%, -10%) scale(1.22)' },
          '50%': { transform: 'translate(-8%, 14%) scale(0.96)' },
          '75%': { transform: 'translate(-14%, -6%) scale(1.18)' },
        },
        'badgePulse': {
          '0%, 100%': { 'box-shadow': '0 0 0 0 rgba(168,85,247,0.4), 0 0 24px rgba(168,85,247,0.2)' },
          '60%': { 'box-shadow': '0 0 0 8px rgba(168,85,247,0), 0 0 32px rgba(168,85,247,0.35)' },
        },
        'fadeInUp': {
          'from': { opacity: '0', transform: 'translateY(28px)' },
          'to': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'blob': 'blob 20s infinite ease-in-out',
        'blob-slow': 'blob 28s infinite ease-in-out',
        'blob-fast': 'blob 16s infinite ease-in-out',
        'fade-in-up': 'fade-in-up 0.6s ease-out forwards',
        'pulse-glow': 'pulse-glow 2.5s ease-in-out infinite',
        'slide-up-fade': 'slide-up-fade 0.5s ease-out forwards',
        // NEW
        'gradient-x': 'gradient-x 4s ease infinite',
        'aurora-drift': 'aurora-drift 24s ease-in-out infinite',
        'aurora-drift-2': 'aurora-drift-2 32s ease-in-out infinite',
        'caret-blink': 'caret-blink 1s step-end infinite',
        'shimmer': 'shimmer 2.5s infinite',
        'float': 'float 6s ease-in-out infinite',
        'panel-float': 'panel-float 9s ease-in-out infinite',
      },
      animationDelay: {
        '200': '200ms',
        '500': '500ms',
        '700': '700ms',
        '1000': '1000ms',
        '1200': '1200ms',
        '2000': '2000ms',
        '4000': '4000ms',
      },
      backgroundSize: {
        '300%': '300%',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
};
