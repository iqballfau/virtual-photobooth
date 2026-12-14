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
          bg: "rgb(var(--color-bg) / <alpha-value>)",
          surface: "rgb(var(--color-surface) / <alpha-value>)",
          primary: "rgb(var(--color-primary) / <alpha-value>)",
          "primary-strong": "rgb(var(--color-primary-strong) / <alpha-value>)",
          "primary-hover": "rgb(var(--color-primary-hover) / <alpha-value>)",
          "primary-ink": "rgb(var(--color-primary-ink) / <alpha-value>)",
          accent: "rgb(var(--color-accent) / <alpha-value>)",
          border: "rgb(var(--color-border) / <alpha-value>)",
          earth: "rgb(var(--color-earth) / <alpha-value>)",
          text: "rgb(var(--color-text) / <alpha-value>)",
          "on-primary": "rgb(var(--color-on-primary) / <alpha-value>)",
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
