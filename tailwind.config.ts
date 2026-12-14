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
        // Palet "Classic Intimate Wedding Stationery"; nilai di globals.css (--rgb-*), hex di themePresets.ts.
        wedding: {
          ivory: "rgb(var(--rgb-ivory) / <alpha-value>)",
          beige: "rgb(var(--rgb-beige) / <alpha-value>)",
          taupe: "rgb(var(--rgb-taupe) / <alpha-value>)",
          mocha: "rgb(var(--rgb-mocha) / <alpha-value>)",
          brown: "rgb(var(--rgb-brown) / <alpha-value>)",
          sage: "rgb(var(--rgb-sage) / <alpha-value>)",
          eucalyptus: "rgb(var(--rgb-eucalyptus) / <alpha-value>)",
          dusty: "rgb(var(--rgb-dusty) / <alpha-value>)",
          blush: "rgb(var(--rgb-blush) / <alpha-value>)",
          olive: "rgb(var(--rgb-olive) / <alpha-value>)",
          "olive-hover": "rgb(var(--rgb-olive-hover) / <alpha-value>)",
          "on-dark": "rgb(var(--rgb-on-dark) / <alpha-value>)",
        },
      },
      // Warna ring bawaan (default Tailwind biru) diganti eucalyptus = --focus-ring.
      ringColor: {
        DEFAULT: "rgb(var(--rgb-eucalyptus) / 0.5)",
      },
      // Border tanpa kelas warna (mis. `border`, `border-t`) memakai taupe, bukan abu-abu dingin.
      borderColor: {
        DEFAULT: "rgb(var(--rgb-taupe) / <alpha-value>)",
      },
      // Bayangan hangat (brown #6B4F3B, alpha 0,08–0,15) menggantikan bayangan hitam bawaan.
      boxShadow: {
        sm: "0 1px 2px rgba(107, 79, 59, 0.08)",
        DEFAULT: "0 1px 3px rgba(107, 79, 59, 0.10), 0 1px 2px rgba(107, 79, 59, 0.08)",
        md: "0 4px 12px rgba(107, 79, 59, 0.10)",
        lg: "0 8px 24px rgba(107, 79, 59, 0.10)",
        xl: "0 12px 32px rgba(107, 79, 59, 0.12)",
        "2xl": "0 20px 48px rgba(107, 79, 59, 0.15)",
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
