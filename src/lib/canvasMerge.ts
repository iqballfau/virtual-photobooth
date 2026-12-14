import type { CapturedPhoto, FrameConfig, FrameSlot } from "@/types/booth";
import { withBasePath } from "./basePath";

/* =====================================================================
 * canvasMerge.ts — hanya dipakai di browser.
 * 1) captureFromVideo : ambil frame kamera, crop ke rasio slot, mirror bila kamera depan
 * 2) renderComposite  : tempel foto ke slot Figma + overlay PNG di atasnya
 * 3) compressToLimit  : turunkan kualitas/ukuran JPEG sampai <= batas upload
 * ===================================================================== */

export interface Rect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/** Hitung area sumber untuk "object-fit: cover" (center-crop) ke rasio target. */
export function coverRect(srcW: number, srcH: number, targetW: number, targetH: number): Rect {
  const srcRatio = srcW / srcH;
  const targetRatio = targetW / targetH;
  if (srcRatio > targetRatio) {
    const sw = srcH * targetRatio;
    return { sx: (srcW - sw) / 2, sy: 0, sw, sh: srcH };
  }
  const sh = srcW / targetRatio;
  return { sx: 0, sy: (srcH - sh) / 2, sw: srcW, sh };
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/jpeg", quality = 0.9): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Gagal membuat gambar dari kanvas."))),
      type,
      quality
    );
  });
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
}

/* ---------------------------- Capture kamera ---------------------------- */

export interface CaptureOptions {
  /** true untuk kamera depan: hasil di-mirror agar sama dengan yang terlihat di preview */
  mirror: boolean;
  /** Rasio slot target (lebar/tinggi) — foto di-crop sekali di sini */
  aspect: number;
  /** Sisi terpanjang maksimum hasil (px). Cukup 1.5x slot terbesar. */
  maxLongSide?: number;
  quality?: number;
}

/**
 * Ambil satu frame dari <video>. Memakai videoWidth/videoHeight sebenarnya
 * (sudah memperhitungkan orientasi portrait/landscape perangkat), lalu
 * center-crop ke rasio slot sehingga tidak ada distorsi.
 */
export async function captureFromVideo(video: HTMLVideoElement, opts: CaptureOptions): Promise<CapturedPhoto> {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) throw new Error("Kamera belum siap. Tunggu sebentar lalu coba lagi.");

  const { sx, sy, sw, sh } = coverRect(vw, vh, opts.aspect, 1);
  const maxLong = opts.maxLongSide ?? 1600;
  const scale = Math.min(1, maxLong / Math.max(sw, sh));
  const outW = Math.round(sw * scale);
  const outH = Math.round(sh * scale);

  const canvas = createCanvas(outW, outH);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");

  ctx.imageSmoothingQuality = "high";
  if (opts.mirror) {
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);

  const blob = await canvasToBlob(canvas, "image/jpeg", opts.quality ?? 0.92);
  return { blob, width: outW, height: outH, mirrored: opts.mirror, capturedAt: Date.now() };
}

/* ----------------------------- Muat gambar ----------------------------- */

async function loadBitmap(source: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      // 'from-image' menghormati orientasi EXIF (penting untuk file dari galeri iOS)
      return await createImageBitmap(source, { imageOrientation: "from-image" });
    } catch {
      /* jatuh ke <img> */
    }
  }
  const url = URL.createObjectURL(source);
  try {
    return await loadImageElement(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${url}`));
    img.src = url;
  });
}

const overlayCache = new Map<string, Promise<HTMLImageElement>>();

/** Overlay bingkai di-cache; bila gagal dimuat, cache dibersihkan agar bisa dicoba lagi. */
export function loadOverlay(url: string): Promise<HTMLImageElement> {
  let p = overlayCache.get(url);
  if (!p) {
    p = loadImageElement(url).catch((e) => {
      overlayCache.delete(url);
      throw e;
    });
    overlayCache.set(url, p);
  }
  return p;
}

/* ------------------------------ Gabung frame ------------------------------ */

export interface CompositeOptions {
  /** Warna latar di balik foto & overlay (mis. theme.bgSurface) */
  background?: string;
  quality?: number;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: ImageBitmap | HTMLImageElement,
  slot: FrameSlot
) {
  const iw = "naturalWidth" in img ? img.naturalWidth : img.width;
  const ih = "naturalHeight" in img ? img.naturalHeight : img.height;
  const { sx, sy, sw, sh } = coverRect(iw, ih, slot.width, slot.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(slot.x, slot.y, slot.width, slot.height); // clip: tidak ada piksel bocor keluar slot
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, slot.x, slot.y, slot.width, slot.height);
  ctx.restore();
}

/**
 * Render hasil akhir: latar → foto di tiap slot → overlay PNG di atas.
 * Foto sudah ter-crop & ter-mirror saat capture, jadi di sini hanya cover-fit
 * (aman bila rasio sedikit berbeda).
 * Bila jumlah foto < jumlah slot, foto terakhir diulang (frame 2/3-strip tetap penuh).
 */
export async function renderComposite(
  frame: FrameConfig,
  photos: CapturedPhoto[],
  opts: CompositeOptions = {}
): Promise<Blob> {
  if (photos.length === 0) throw new Error("Belum ada foto untuk digabung.");

  const canvas = createCanvas(frame.canvasWidth, frame.canvasHeight);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");
  ctx.imageSmoothingQuality = "high";

  ctx.fillStyle = opts.background ?? "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const [overlay, bitmaps] = await Promise.all([
    loadOverlay(withBasePath(frame.overlayUrl)),
    Promise.all(photos.map((p) => loadBitmap(p.blob))),
  ]);

  try {
    frame.slots.forEach((slot, i) => {
      const bmp = bitmaps[Math.min(i, bitmaps.length - 1)];
      drawCover(ctx, bmp, slot);
    });
    ctx.drawImage(overlay, 0, 0, frame.canvasWidth, frame.canvasHeight);
  } finally {
    for (const b of bitmaps) if ("close" in b) b.close();
  }

  return canvasToBlob(canvas, "image/jpeg", opts.quality ?? 0.92);
}

/* ------------------------------- Kompresi ------------------------------- */

/**
 * Turunkan kualitas (lalu dimensi) sampai ukuran <= maxBytes.
 * Dipanggil setelah renderComposite sebelum upload (batas 2 MB di spec).
 */
export async function compressToLimit(blob: Blob, maxBytes: number): Promise<Blob> {
  if (blob.size <= maxBytes) return blob;

  const bmp = await loadBitmap(blob);
  const w = "naturalWidth" in bmp ? bmp.naturalWidth : bmp.width;
  const h = "naturalHeight" in bmp ? bmp.naturalHeight : bmp.height;

  try {
    let scale = 1;
    for (let round = 0; round < 4; round++) {
      const canvas = createCanvas(w * scale, h * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);

      for (const q of [0.85, 0.75, 0.65, 0.55]) {
        const out = await canvasToBlob(canvas, "image/jpeg", q);
        if (out.size <= maxBytes) return out;
      }
      scale *= 0.85;
    }
    throw new Error("Foto terlalu besar dan tidak bisa dikompres lebih lanjut.");
  } finally {
    if ("close" in bmp) bmp.close();
  }
}
