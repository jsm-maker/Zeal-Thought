import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Zeal Education Group palette (Collective Voice spec)
        primary: "#023366", // Zeal navy
        accent: "#0066CC", // bright blue for buttons
        positive: "#22C55E",
        neutral: "#6B7280",
        negative: "#EF4444",
        card: "#F9FAFB",
      },
    },
  },
  plugins: [],
};

export default config;
