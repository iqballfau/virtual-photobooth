import type { EventRecord, EventTheme } from "@/types/booth";

/**
 * Preset tema visual per acara. Preset mengalahkan warna `theme` dari data event
 * (aturan prioritas: preset > event.theme). Acara tanpa preset tidak tersentuh.
 */
export type ThemePresetId = "stationery-gold";

/** Palet "Classic Intimate Wedding Stationery" (hex; sama dengan --wedding-* di globals.css). */
export const STATIONERY_GOLD_PALETTE = {
  maroon: "#5C161D",
  maroonDeep: "#430E14",
  cream: "#F8F4EE",
  linen: "#EFE9E0",
  gold: "#C69C45",
  goldSoft: "#E0BE74",
  goldDeep: "#84621D",
  ink: "#2A1215",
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
      bgPrimary: STATIONERY_GOLD_PALETTE.maroon,
      bgSurface: STATIONERY_GOLD_PALETTE.cream,
      accent: STATIONERY_GOLD_PALETTE.goldDeep,
      textOnDark: STATIONERY_GOLD_PALETTE.cream,
      textOnLight: STATIONERY_GOLD_PALETTE.ink,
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
