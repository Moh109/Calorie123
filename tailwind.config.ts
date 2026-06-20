import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // WHOOP-style near-black canvas with lifted cards.
        bg: "#05070a",
        card: "#0e1218",
        cardlight: "#161c24",
        line: "rgba(255,255,255,0.07)",
        // Vibrant per-metric accents that pop on black.
        accent: "#15e08a", // calories / primary
        protein: "#3f9bff",
        carbs: "#ffc24b",
        fat: "#ff5c7a",
        muted: "#7d8a99",
        faint: "#4b5563",
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      letterSpacing: {
        label: "0.14em",
      },
      boxShadow: {
        ring: "0 0 40px rgba(21,224,138,0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
