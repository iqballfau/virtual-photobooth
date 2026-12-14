/**
 * scripts/verify_frames.mjs
 * Memverifikasi PNG bingkai terhadap src/lib/frameConfig.ts:
 *  1. Ukuran piksel PNG = canvasWidth x canvasHeight.
 *  2. SEMUA piksel di dalam persegi tiap slot ber-alpha 0 (transparan penuh).
 *  3. Pita aman 8 px di luar tiap slot berisi kertas polos (opak, warna krem) -
 *     artinya tidak ada garis/ornamen/teks yang lebih dekat dari 8 px ke slot.
 *  4. Ukuran file < 400 KB.
 * Exit code 1 bila ada pelanggaran.
 *
 * Jalankan: node scripts/verify_frames.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const MAX_BYTES = 400 * 1024;
const SAFE_PX = 8;
const PAPER = [0xf6, 0xf3, 0xed]; // kertas ivory #F6F3ED (palet Classic Intimate Wedding Stationery)
const PAPER_TOL = 3;

// Baca konfigurasi langsung dari frameConfig.ts (sumber kebenaran) tanpa mengeksekusi TS.
const src = fs.readFileSync(path.join(ROOT, "src", "lib", "frameConfig.ts"), "utf8");
const frameRe =
  /id:\s*"([^"]+)"[\s\S]*?overlayUrl:\s*"([^"]+)"[\s\S]*?canvasWidth:\s*(\d+)[\s\S]*?canvasHeight:\s*(\d+)[\s\S]*?slots:\s*\[([\s\S]*?)\]\s*,?\s*\}/g;
const slotRe = /\{\s*x:\s*(\d+),\s*y:\s*(\d+),\s*width:\s*(\d+),\s*height:\s*(\d+)\s*\}/g;

const frames = [...src.matchAll(frameRe)].map((m) => ({
  id: m[1],
  file: path.join(ROOT, "public", m[2]),
  w: +m[3],
  h: +m[4],
  slots: [...m[5].matchAll(slotRe)].map((s) => ({ x: +s[1], y: +s[2], width: +s[3], height: +s[4] })),
}));

if (frames.length === 0) {
  console.error("Tidak ada bingkai terbaca dari frameConfig.ts");
  process.exit(1);
}

let failures = 0;
const fail = (msg) => {
  failures++;
  console.error(`  GAGAL  ${msg}`);
};

for (const f of frames) {
  console.log(`\n${f.id}  (${path.relative(ROOT, f.file)})`);
  if (!fs.existsSync(f.file)) {
    fail("file tidak ada");
    continue;
  }
  const bytes = fs.statSync(f.file).size;
  const { data, info } = await sharp(f.file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => (y * info.width + x) * 4;

  // 1. Ukuran
  if (info.width !== f.w || info.height !== f.h) fail(`ukuran ${info.width}x${info.height}, seharusnya ${f.w}x${f.h}`);
  else console.log(`  LULUS  ukuran ${info.width}x${info.height}`);

  // 4. Ukuran file
  if (bytes >= MAX_BYTES) fail(`ukuran file ${(bytes / 1024).toFixed(1)} KB (maks ${MAX_BYTES / 1024} KB)`);
  else console.log(`  LULUS  ukuran file ${(bytes / 1024).toFixed(1)} KB`);

  f.slots.forEach((s, i) => {
    // 2. Slot transparan penuh
    let opaque = 0;
    for (let y = s.y; y < s.y + s.height; y++)
      for (let x = s.x; x < s.x + s.width; x++) if (data[px(x, y) + 3] !== 0) opaque++;
    if (opaque) fail(`slot ${i + 1}: ${opaque} piksel tidak transparan (alpha != 0)`);
    else console.log(`  LULUS  slot ${i + 1} (${s.x},${s.y} ${s.width}x${s.height}) transparan penuh`);

    // 3. Pita aman di luar slot
    let dirty = 0;
    for (let y = s.y - SAFE_PX; y < s.y + s.height + SAFE_PX; y++)
      for (let x = s.x - SAFE_PX; x < s.x + s.width + SAFE_PX; x++) {
        const inside = x >= s.x && x < s.x + s.width && y >= s.y && y < s.y + s.height;
        if (inside || x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
        const k = px(x, y);
        const ok = data[k + 3] === 255 && PAPER.every((c, j) => Math.abs(data[k + j] - c) <= PAPER_TOL);
        if (!ok) dirty++;
      }
    if (dirty) fail(`slot ${i + 1}: ${dirty} piksel non-kertas dalam ${SAFE_PX} px dari tepi slot`);
    else console.log(`  LULUS  slot ${i + 1}: pita aman ${SAFE_PX} px bersih`);
  });
}

if (failures) {
  console.error(`\n${failures} pelanggaran ditemukan.`);
  process.exit(1);
}
console.log(`\nSemua ${frames.length} bingkai lulus verifikasi.`);
