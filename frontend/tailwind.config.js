/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0F2A2E",
        surface: "#F6F8F7",
        teal: {
          50: "#EDF7F6",
          100: "#D3ECEA",
          500: "#0E7C7B",
          600: "#0B6463",
          700: "#08504F",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Sora", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
