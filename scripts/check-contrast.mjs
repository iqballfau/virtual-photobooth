/**
 * scripts/check-contrast.mjs
 * Pemeriksaan palet "Classic Intimate Wedding Stationery" (scope [data-theme="stationery-gold"],
 * juga dipakai halaman admin). Tanpa dependency. Exit code 1 bila:
 *   1. ada pasangan teks/komponen yang gagal ambang kontras WCAG 2.x,
 *   2. token di globals.css / themePresets.ts / tailwind.config.ts tidak sinkron dengan palet ini,
 *   3. masih ada warna palet lama (hex atau nama kelas token lama) di kode sumber.
 *
 * Warna ber-opacity ditulis "token@alpha" (dicampur di atas latarnya) atau "token@alpha|base".
 *
 * Jalankan: node scripts/check-contrast.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

// Sumber kebenaran palet. Harus sama dengan --rgb-* (globals.css), STATIONERY_GOLD_PALETTE
// (themePresets.ts) dan kunci wedding-* (tailwind.config.ts).
const T = {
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
  "olive-hover": "#4E6247",
  "on-dark": "#FFFFFF",
  // hanya sebagai latar uji terburuk untuk overlay di atas foto
  white: "#FFFFFF",
  black: "#000000",
};

const NORMAL = 4.5; // teks biasa
const LARGE = 3; // teks besar (>= 24px, atau >= 18.66px tebal) / ikon & batas fungsional / ring fokus

// [foreground, background, ambang, keterangan]
const PAIRS = [
  // Teks isi
  ["brown", "ivory", NORMAL, "teks isi, label, quote di latar/kartu ivory"],
  ["brown", "beige", NORMAL, "teks di panel beige (kotak audio, admin)"],
  ["brown@0.9", "ivory", NORMAL, "teks sekunder & placeholder (text-wedding-brown/90 = --text-muted)"],
  ["brown@0.9", "beige", NORMAL, "teks sekunder di panel beige (durasi audio)"],
  ["mocha", "ivory", LARGE, "nama mempelai script 42px & judul 24px tebal (teks besar saja)"],
  ["olive", "ivory", NORMAL, "teks hijau kecil: Kembali, tombol outline, tanggal, tautan kecil"],
  ["olive", "beige@0.6", NORMAL, "tombol outline saat hover (hover:bg-wedding-beige/60)"],
  ["olive-hover", "ivory", NORMAL, "tautan kecil saat hover"],
  ["olive-hover", "sage@0.2", NORMAL, "tombol Tampilkan di admin"],
  ["olive-hover", "sage@0.4", NORMAL, "tombol Tampilkan di admin saat hover"],
  // Tombol
  ["on-dark", "olive", NORMAL, "teks putih di CTA olive"],
  ["on-dark", "olive-hover", NORMAL, "teks putih di CTA saat hover/active"],
  ["ivory", "olive", NORMAL, "alternatif teks ivory di CTA olive"],
  ["on-dark", "brown", NORMAL, "tombol Stop rekam, badge HIDDEN admin"],
  ["brown", "taupe@0.5|beige", NORMAL, "tombol beige admin saat hover"],
  // Aksen romantis
  ["brown", "blush", NORMAL, "teks di badge blush, ::selection, banner in-app"],
  ["brown", "blush@0.6", NORMAL, "pesan error lembut (bg-wedding-blush/60)"],
  // Layar kamera (latar brown)
  ["blush", "brown", NORMAL, "label langkah kamera (blush di atas brown)"],
  ["on-dark", "brown", NORMAL, "teks putih di layar kamera"],
  // Overlay
  ["on-dark", "brown@0.85|white", NORMAL, "teks overlay unggah di atas foto putih (terburuk)"],
  ["on-dark", "brown@0.85|black", NORMAL, "teks overlay unggah di atas foto gelap"],
  ["on-dark", "brown@0.9|white", NORMAL, "pesan error kamera di atas video terang (terburuk)"],
  // Batas komponen & fokus (>= 3:1)
  ["eucalyptus", "ivory", LARGE, "ring fokus, border tombol sekunder, ikon"],
  ["mocha", "ivory", LARGE, "border input nama/PIN"],
  ["eucalyptus", "ivory", LARGE, "border fokus input (+ ring sage dekoratif)"],
  ["blush", "brown", LARGE, "ring fokus di layar kamera"],
];

const NOTES = [
  ["eucalyptus", "ivory", "Eucalyptus #6E856F: ikon/border/ring saja; teks kecil memakai olive"],
  ["eucalyptus", "beige", "di atas beige juga < 4,5:1"],
  ["on-dark", "eucalyptus", "putih di atas eucalyptus 4,00:1 GAGAL -> tombol isi memakai olive"],
  ["mocha", "beige", "mocha tidak dipakai untuk teks kecil"],
  ["olive", "beige", "olive di atas beige penuh 4,49:1 -> hover outline memakai beige/60"],
  ["taupe", "ivory", "Taupe: border/divider dekoratif; label caps memakai brown"],
  ["sage", "ivory", "Sage: aksen daun & ring input dekoratif"],
  ["dusty", "ivory", "Dusty: aksen kecil (border badge/error)"],
  ["brown", "taupe", "tombol nonaktif (taupe + brown); WCAG mengecualikan kontrol nonaktif"],
  ["brown", "dusty", "dusty tidak dipakai sebagai latar teks"],
];

/* ------------------------------ Kontras ------------------------------ */

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** "token", "token@alpha" (di atas `under`), atau "token@alpha|base". */
function resolve(spec, under = hexToRgb(T.ivory)) {
  const [colorPart, basePart] = spec.split("|");
  const [name, alphaStr] = colorPart.split("@");
  if (!T[name]) throw new Error(`Token tidak dikenal: ${name}`);
  const rgb = hexToRgb(T[name]);
  const alpha = alphaStr ? Number(alphaStr) : 1;
  if (alpha >= 1) return rgb;
  const base = basePart ? resolve(basePart) : under;
  return rgb.map((c, i) => Math.round(c * alpha + base[i] * (1 - alpha)));
}

function luminance(rgb) {
  const ch = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function ratio(fgSpec, bgSpec) {
  const bg = resolve(bgSpec);
  const fg = resolve(fgSpec, bg);
  const [l1, l2] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

let failed = 0;
console.log('Kontras palet "Classic Intimate Wedding Stationery" (WCAG 2.x)\n');
for (const [fg, bg, min, note] of PAIRS) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(
    `${ok ? "LULUS" : "GAGAL"}  ${`${fg} / ${bg}`.padEnd(34)} ${r.toFixed(2).padStart(5)}:1  (min ${min}:1, ${note})`
  );
}
console.log("\nCatatan (tidak dinilai):");
for (const [fg, bg, note] of NOTES) {
  console.log(`INFO   ${`${fg} / ${bg}`.padEnd(34)} ${ratio(fg, bg).toFixed(2).padStart(5)}:1  ${note}`);
}

/* --------------------------- Sinkronisasi token --------------------------- */

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Number(v).toString(16).padStart(2, "0")).join("").toUpperCase();
const PALETTE_KEYS = Object.keys(T).filter((k) => k !== "white" && k !== "black");
const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

console.log("\nSinkronisasi token:");
let syncErrors = 0;
const css = read("src/app/globals.css");
const presets = read("src/lib/themePresets.ts");
const tw = read("tailwind.config.ts");
for (const key of PALETTE_KEYS) {
  const want = T[key].toUpperCase();
  const m = css.match(new RegExp(`--rgb-${key}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`));
  const cssHex = m ? toHex(m[1], m[2], m[3]) : null;
  const pm = presets.match(new RegExp(`\\b${camel(key)}:\\s*"(#[0-9A-Fa-f]{6})"`));
  const presetHex = pm ? pm[1].toUpperCase() : null;
  const twOk = tw.includes(`rgb(var(--rgb-${key}) / <alpha-value>)`);
  const ok = cssHex === want && presetHex === want && twOk;
  if (!ok) syncErrors++;
  console.log(
    `${ok ? "LULUS" : "GAGAL"}  ${key.padEnd(12)} ${want}  css=${cssHex ?? "-"} preset=${presetHex ?? "-"} tailwind=${twOk ? "ada" : "-"}`
  );
}

/* --------------------------- Sisa warna lama --------------------------- */

// Palet sebelumnya (trial sage & produksi maroon) + warna yang dilarang (hitam murni, dsb.).
const OLD_HEX = [
  "#F8F8F8", "#C8D8B8", "#6F8F6B", "#5B7957", "#4E6A4A", "#435A40", "#F6C8CF", "#C9A27A", "#6B4F33", "#2D362C",
  "#5C161D", "#4A1117", "#7A1F28", "#C8A96A", "#B8954F", "#F5EFE3", "#FBF8F1", "#2B1A14",
];
const OLD_RGBA = ["45,54,44", "200,216,184", "246,200,207"];
const OLD_CLASS = /\bwedding-(bg|surface|primary|primary-strong|primary-hover|primary-ink|accent|border|earth|text|on-primary)\b(?![-\w])/;
// Hex yang sengaja tetap: QR (hitam/putih agar terbaca pemindai) dan fallback kanvas.
const ALLOW = [
  ["src/components/admin/EventQRCode.tsx", /#000000|#ffffff/i],
  ["src/lib/canvasMerge.ts", /#ffffff/i],
];
const SCAN_DIRS = ["src", "scripts"];
const SCAN_FILES = ["tailwind.config.ts", "docs/EVENT_APRILIVIA_IQBAL.trial.json"];
const SELF = path.join("scripts", "check-contrast.mjs");

function walk(dir, out = []) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "fonts" && e.name !== "node_modules") walk(rel, out);
    } else if (/\.(tsx?|mjs|js|css|json)$/.test(e.name)) out.push(rel);
  }
  return out;
}

console.log("\nSisa warna lama / terlarang:");
let leftovers = 0;
const files = [...SCAN_DIRS.flatMap((d) => walk(d)), ...SCAN_FILES].filter((f) => f !== SELF);
for (const file of files) {
  const lines = read(file).split("\n");
  lines.forEach((line, i) => {
    const hits = [];
    for (const hex of OLD_HEX) if (line.toUpperCase().includes(hex)) hits.push(hex);
    for (const rgba of OLD_RGBA) if (line.replace(/\s/g, "").includes(`(${rgba},`)) hits.push(`rgba(${rgba},…)`);
    const cls = line.match(OLD_CLASS);
    if (cls) hits.push(cls[0]);
    const black = line.match(/#000000\b|#000\b/i);
    if (black && !ALLOW.some(([f, re]) => f === file && re.test(line))) hits.push(black[0]);
    if (hits.length) {
      leftovers++;
      console.log(`GAGAL  ${file}:${i + 1}  ${hits.join(", ")}`);
    }
  });
}
if (leftovers === 0) console.log(`LULUS  ${files.length} file bersih dari warna palet lama.`);

if (failed > 0 || syncErrors > 0 || leftovers > 0) {
  console.error(`\n${failed} pasangan kontras gagal, ${syncErrors} token tidak sinkron, ${leftovers} sisa warna lama.`);
  process.exit(1);
}
console.log("\nSemua pemeriksaan lulus.");
