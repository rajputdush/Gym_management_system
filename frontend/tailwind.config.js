/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F1EFE9",
        surface: "#FFFFFF",
        ink: "#1A1816",
        "ink-soft": "#6B655D",
        "ink-faint": "#9C958A",
        line: "#E1DDD1",
        iron: {
          900: "#141311",
          800: "#201D19",
          700: "#2C2823",
          600: "#3A342D",
          500: "#524A40",
        },
        primary: {
          50: "#FBEAE7",
          100: "#F3CFC7",
          300: "#DE8A78",
          500: "#C1503A",
          600: "#B23A2E",
          700: "#8E2E24",
          900: "#5C1E18",
        },
        success: {
          50: "#EAF2E9",
          100: "#CFE3CD",
          500: "#3E7A4B",
          600: "#336640",
        },
        steel: {
          50: "#EEF1F1",
          100: "#D8DFDF",
          500: "#5B6B6E",
          600: "#495659",
        },
        danger: {
          100: "#F5DAD3",
          500: "#B23A2E",
          600: "#8E2E24",
        },
      },
      fontFamily: {
        display: ["'Oswald'", "sans-serif"],
        sans: ["'IBM Plex Sans'", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(20,19,17,0.08)",
        panel: "0 12px 32px rgba(20,19,17,0.28)",
      },
    },
  },
  plugins: [],
};
