/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./context/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#FF6B00",
        "primary-hover": "#FF8C3A",
        background: "#121212",
        "background-deep": "#0B0B0F",
        card: "#1E1E1E",
        "card-alt": "#2D2D2D",
        border: "#2D2D2D",
      },
    },
  },
  plugins: [],
};
