/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brandPurple: '#A855F7', // The Electric Lavender
        brandDark: '#0D0D0D',   // Deep Charcoal Background
        brandCard: '#1A1A1A',   // Lighter Charcoal for Cards
        brandGray: '#262626',   // Subtle borders
        brand: 'rgb(var(--brand-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
