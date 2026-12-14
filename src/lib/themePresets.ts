import type { EventRecord, EventTheme } from "@/types/booth";

/**
 * Preset tema visual per acara. Preset mengalahkan warna `theme` dari data event
 * (aturan prioritas: preset > event.theme). Acara tanpa preset tidak tersentuh.
 */
export type ThemePresetId = "stationery-gold";

/**
 * Palet "Classic Intimate Wedding Stationery" (hex; sama dengan --rgb-* di globals.css
 * dan wedding-* di tailwind.config.ts). Id preset tetap "stationery-gold" agar data event
 * & varian Tailwind `wedding:` tidak berubah.
 */
export const STATIONERY_GOLD_PALETTE = {
  ivory: "#F6F3ED",
  beige: "#E7E1D6",
  taupe: "#BFAF9D",
  mocha: "#8B735B",
  brown: "#6B4F3B",
  sage: "#A8B59A",
  eucalyptus: "#6E856F",
  dusty: "#D8A8A4",
  blush: "#F2C7C4",
  olive: "#556B4D",
  oliveHover: "#4E6247",
  onDark: "#FFFFFF",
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
      // Tombol utama olive berteks putih (5,84:1).
      bgPrimary: STATIONERY_GOLD_PALETTE.olive,
      // Juga latar canvas saat menggabungkan foto + bingkai (sama dengan kertas bingkai).
      bgSurface: STATIONERY_GOLD_PALETTE.ivory,
      // Dipakai sebagai border input nama: mocha (4,03:1) memenuhi batas komponen >= 3:1.
      accent: STATIONERY_GOLD_PALETTE.mocha,
      textOnDark: STATIONERY_GOLD_PALETTE.onDark,
      textOnLight: STATIONERY_GOLD_PALETTE.brown,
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
