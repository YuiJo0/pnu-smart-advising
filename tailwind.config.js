
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'pnu-purple': '#6A1B9A',
        'pnu-gold': '#D4AF37',
      },
    },
  },
  plugins: [],
}
