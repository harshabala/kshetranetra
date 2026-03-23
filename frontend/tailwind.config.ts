import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        kn: {
          bg: "#0A0A0F",
          surface: "#111827",
          card: "#1A1A2E",
          friendly: "#00FF88",
          info: "#0088FF",
          warning: "#FF6600",
          hostile: "#FF0044",
          highlight: "#FFCC00",
          neutral: "#9966FF",
        },
      },
      fontFamily: {
        mono: ["Space Mono", "JetBrains Mono", "SF Mono", "monospace"],
        sans: ["Orbitron", "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
