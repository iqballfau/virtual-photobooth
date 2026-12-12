import type { FrameConfig, FrameSlot } from "@/types/booth";

/**
 * Definisi bingkai. Angka HARUS sama persis dengan panel Figma
 * (X, Y, Width, Height dalam px, 0,0 = kiri atas, ekspor PNG 1x).
 * Sumber: Master Specification bagian 3.
 */
export const FRAMES: readonly FrameConfig[] = [
  {
    id: "frame-2strip-1080x1620",
    name: "Classic 2-Strip",
    overlayUrl: "/frames/frame-2strip-1080x1620.png",
    canvasWidth: 1080,
    canvasHeight: 1620,
    slots: [
      { x: 110, y: 190, width: 860, height: 560 },
      { x: 110, y: 790, width: 860, height: 560 },
    ],
  },
  {
    id: "frame-3strip-1080x1920",
    name: "Editorial 3-Strip",
    overlayUrl: "/frames/frame-3strip-1080x1920.png",
    canvasWidth: 1080,
    canvasHeight: 1920,
    slots: [
      { x: 140, y: 160, width: 800, height: 470 },
      { x: 140, y: 660, width: 800, height: 470 },
      { x: 140, y: 1160, width: 800, height: 470 },
    ],
  },
  {
    id: "frame-single-1080x1350",
    name: "Single Portrait",
    overlayUrl: "/frames/frame-single-1080x1350.png",
    canvasWidth: 1080,
    canvasHeight: 1350,
    slots: [{ x: 90, y: 150, width: 900, height: 960 }],
  },
] as const;

export const DEFAULT_FRAME_ID = FRAMES[0].id;

export function getFrameById(id: string): FrameConfig | undefined {
  return FRAMES.find((f) => f.id === id);
}

/** Versi yang melempar error jelas bila id tak dikenal (dipakai server saat validasi upload). */
export function requireFrame(id: string): FrameConfig {
  const frame = getFrameById(id);
  if (!frame) throw new Error(`Frame tidak dikenal: ${id}`);
  return frame;
}

/** Rasio lebar/tinggi slot, dipakai untuk crop kamera & overlay panduan di preview. */
export function slotAspect(slot: FrameSlot): number {
  return slot.width / slot.height;
}

/**
 * Validasi konfigurasi (dipanggil di dev / test) agar salah ketik koordinat
 * ketahuan sebelum acara berlangsung. Mengembalikan daftar masalah (kosong = OK).
 */
export function validateFrame(frame: FrameConfig): string[] {
  const issues: string[] = [];
  frame.slots.forEach((s, i) => {
    const label = `${frame.id} slot ${i + 1}`;
    if (s.width <= 0 || s.height <= 0) issues.push(`${label}: ukuran tidak valid`);
    if (s.x < 0 || s.y < 0 || s.x + s.width > frame.canvasWidth || s.y + s.height > frame.canvasHeight) {
      issues.push(`${label}: keluar dari kanvas ${frame.canvasWidth}x${frame.canvasHeight}`);
    }
    for (let j = i + 1; j < frame.slots.length; j++) {
      const o = frame.slots[j];
      const overlap = s.x < o.x + o.width && o.x < s.x + s.width && s.y < o.y + o.height && o.y < s.y + s.height;
      if (overlap) issues.push(`${label} tumpang tindih dengan slot ${j + 1}`);
    }
  });
  return issues;
}
