import type { EventRecord, EventTheme } from "@/types/booth";

/**
 * Preset tema visual per acara. Preset mengalahkan warna `theme` dari data event
 * (aturan prioritas: preset > event.theme). Acara tanpa preset tidak tersentuh.
 */
export type ThemePresetId = "stationery-gold";

/**
 * Palet trial "Fresh Romantic" (hex; sama dengan --color-* di globals.css).
 * Id preset tetap "stationery-gold" agar data event & varian Tailwind `wedding:` tidak berubah.
 */
export const STATIONERY_GOLD_PALETTE = {
  bg: "#F8F8F8",
  surface: "#C8D8B8",
  primary: "#6F8F6B",
  primaryStrong: "#5B7957",
  primaryHover: "#4E6A4A",
  primaryInk: "#435A40",
  accent: "#F6C8CF",
  border: "#C9A27A",
  earth: "#6B4F33",
  text: "#2D362C",
  onPrimary: "#F8F8F8",
} as const;

interface ThemePreset {
  id: ThemePresetId;
  /** Menimpa event.theme agar inline style komponen ikut memakai palet preset. */
  theme: EventTheme;
}

const PRESETS: Record<ThemePresetId, ThemePreset> = {
  "stationery-gold": {
    id: "stationery-gold",
    theme: {
      // Tombol berteks putih memakai sage tua (#5B7957) agar kontras >= 4,5:1.
      bgPrimary: STATIONERY_GOLD_PALETTE.primaryStrong,
      // Juga latar canvas saat menggabungkan foto + bingkai.
      bgSurface: STATIONERY_GOLD_PALETTE.bg,
      accent: STATIONERY_GOLD_PALETTE.primaryInk,
      textOnDark: STATIONERY_GOLD_PALETTE.onPrimary,
      textOnLight: STATIONERY_GOLD_PALETTE.text,
    },
  },
};

/** Fallback bila data event belum punya field `themePreset`. */
const SLUG_DEFAULT_PRESET: Record<string, ThemePresetId> = {
  "aprilivia-iqbal": "stationery-gold",
};

function isPresetId(value: unknown): value is ThemePresetId {
  return typeof value === "string" && value in PRESETS;
}

/**
 * Preset aktif untuk sebuah acara:
 * - `themePreset` berisi id valid  -> preset itu
 * - `themePreset` ada tapi kosong/"none"/tak dikenal -> tanpa preset
 * - `themePreset` tidak ada       -> fallback berdasarkan slug
 */
export function resolveThemePreset(event: EventRecord): ThemePresetId | null {
  if (event.themePreset !== undefined) {
    return isPresetId(event.themePreset) ? event.themePreset : null;
  }
  return SLUG_DEFAULT_PRESET[event.slug] ?? null;
}

/** Salinan event dengan `theme` ditimpa preset; event tanpa preset dikembalikan apa adanya. */
export function applyThemePreset(event: EventRecord, presetId: ThemePresetId | null): EventRecord {
  if (!presetId) return event;
  return { ...event, theme: { ...PRESETS[presetId].theme } };
}
