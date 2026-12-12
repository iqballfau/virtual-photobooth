import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const CACHE_DIR = path.join(process.cwd(), ".cache", "thumbs");
const MAX_CACHE_BYTES = 500 * 1024 * 1024; // 500 MB

let cacheInitialized = false;

async function initCache() {
  if (cacheInitialized) return;
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    cacheInitialized = true;
  } catch (err) {
    console.error("[imageThumb] Failed to create cache dir:", err);
  }
}

async function cleanCacheIfNeeded() {
  try {
    const files = await fs.readdir(CACHE_DIR);
    let totalSize = 0;
    const fileStats = await Promise.all(
      files.map(async (f) => {
        const p = path.join(CACHE_DIR, f);
        const stat = await fs.stat(p);
        totalSize += stat.size;
        return { path: p, time: stat.mtimeMs, size: stat.size };
      })
    );

    if (totalSize <= MAX_CACHE_BYTES) return;

    fileStats.sort((a, b) => a.time - b.time);

    for (const f of fileStats) {
      if (totalSize <= MAX_CACHE_BYTES * 0.8) break; // hapus sampai 80% dari batas
      await fs.unlink(f.path).catch(() => {});
      totalSize -= f.size;
    }
  } catch (err) {
    console.error("[imageThumb] Failed to clean cache:", err);
  }
}

function thumbCachePath(id: string, width: number): string {
  const hash = crypto.createHash("md5").update(`${id}_${width}`).digest("hex");
  return path.join(CACHE_DIR, `${hash}.jpg`);
}

/** Baca thumbnail dari cache disk. Mengembalikan null bila belum ada (tidak menyentuh Drive). */
export async function readThumbFromCache(id: string, width: number): Promise<Buffer | null> {
  await initCache();
  try {
    return await fs.readFile(thumbCachePath(id, width));
  } catch {
    return null;
  }
}

/** Simpan thumbnail ke cache disk (fire-and-forget; kegagalan hanya dicatat). */
export function writeThumbToCache(id: string, width: number, data: Buffer): void {
  fs.writeFile(thumbCachePath(id, width), data)
    .then(() => cleanCacheIfNeeded())
    .catch((err) => console.error("[imageThumb] Cache write error:", err));
}

export async function getThumbBuffer(
  id: string,
  width: number,
  fetchSource: () => Promise<Buffer>
): Promise<Buffer> {
  const cached = await readThumbFromCache(id, width);
  if (cached) return cached;

  const sourceBuffer = await fetchSource();
  const resized = await resizeBufferDirectly(sourceBuffer, width);
  writeThumbToCache(id, width, resized);
  return resized;
}

export async function resizeBufferDirectly(buffer: Buffer, width: number): Promise<Buffer> {
  return sharp(buffer)
    .resize({ width, withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
}

export async function deleteThumbCache(id: string): Promise<void> {
  await initCache();
  const widths = [400, 800, 1600];
  await Promise.all(
    widths.map(async (w) => {
      await fs.unlink(thumbCachePath(id, w)).catch(() => {});
    })
  );
}
