/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: '#278DCF',
        'primary-light': '#5BA3D9',
        'primary-dark': '#1A6BA3',
        background: '#EFEFEF',
      },
      fontFamily: {
        'montserrat': ['Montserrat', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        'serif': ['Playfair Display', 'Georgia', 'serif'],
      }
    },
  },
  plugins: [],
}