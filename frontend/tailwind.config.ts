import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        hud: {
          bg: "#0a0a0a",
          green: "#00ff41",
          amber: "#ffbf00",
          red: "#ff0040",
          cyan: "#00e5ff",
          "dim-green": "#004d18",
          "dim-amber": "#4d3800",
        },
        kn: {
          bg: "rgb(var(--kn-bg-rgb) / <alpha-value>)",
          "bg-deep": "rgb(var(--kn-bg-deep-rgb) / <alpha-value>)",
          surface: "var(--kn-surface)",
          "surface-strong": "var(--kn-surface-strong)",
          card: "var(--kn-card)",
          friendly: "rgb(var(--kn-friendly-rgb) / <alpha-value>)",
          info: "rgb(var(--kn-info-rgb) / <alpha-value>)",
          warning: "rgb(var(--kn-warning-rgb) / <alpha-value>)",
          hostile: "rgb(var(--kn-hostile-rgb) / <alpha-value>)",
          highlight: "rgb(var(--kn-highlight-rgb) / <alpha-value>)",
          neutral: "rgb(var(--kn-neutral-rgb) / <alpha-value>)",
          amber: "rgb(var(--kn-amber-rgb) / <alpha-value>)",
        },
      },
      fontFamily: {
        mono: ["IBM Plex Mono", "JetBrains Mono", "SF Mono", "monospace"],
        sans: ["Barlow Condensed", "system-ui", "sans-serif"],
        serif: ["Crimson Pro", "Georgia", "serif"],
        display: ["Crimson Pro", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
