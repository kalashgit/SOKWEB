import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sok: { ivory: "#F5F0E6", forest: "#173D2B", orange: "#F28A24", leaf: "#263D29" }
      },
      fontFamily: {
        sans: ["DM Sans", "sans-serif"],
        editorial: ["Playfair Display", "Georgia", "serif"]
      }
    }
  },
  plugins: []
} satisfies Config;
