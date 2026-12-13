import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        wedding: {
          maroon: "rgb(var(--wedding-maroon) / <alpha-value>)",
          "maroon-deep": "rgb(var(--wedding-maroon-deep) / <alpha-value>)",
          cream: "rgb(var(--wedding-cream) / <alpha-value>)",
          linen: "rgb(var(--wedding-linen) / <alpha-value>)",
          gold: "rgb(var(--wedding-gold) / <alpha-value>)",
          "gold-soft": "rgb(var(--wedding-gold-soft) / <alpha-value>)",
          "gold-deep": "rgb(var(--wedding-gold-deep) / <alpha-value>)",
          ink: "rgb(var(--wedding-ink) / <alpha-value>)",
        },
      },
      fontFamily: {
        // Utility baru khusus tema; font-serif/font-sans bawaan TIDAK diubah agar acara lain tetap sama.
        script: ["var(--font-wedding-script)", "'Great Vibes'", "cursive"],
        "wedding-serif": ["var(--font-wedding-serif)", "'Cormorant Garamond'", "Georgia", "serif"],
        "wedding-sans": ["var(--font-wedding-sans)", "'Plus Jakarta Sans'", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      keyframes: {
        "step-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "modal-in": {
          "0%": { opacity: "0", transform: "scale(0.96) translateY(6px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        "overlay-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "step-in": "step-in 280ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "modal-in": "modal-in 250ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "overlay-in": "overlay-in 220ms ease-out both",
        "fade-in": "fade-in 200ms ease-out both",
      },
    },
  },
  plugins: [
    // `wedding:` = hanya berlaku di bawah scope tema stationery-gold; acara lain tidak terpengaruh.
    plugin(({ addVariant }) => {
      addVariant("wedding", '[data-theme="stationery-gold"] &');
    }),
  ],
};

export default config;
