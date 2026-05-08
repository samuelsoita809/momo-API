/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  important: '#root',
  theme: {
    extend: {
      colors: {
        momo: {
          yellow: '#FFCC00',
          blue: '#004F9F',
          dark: '#1A1A1A',
        }
      }
    },
  },
  corePlugins: {
    preflight: false,
  },
  plugins: [],
}
