/**
 * scripts/check-contrast.mjs
 * Menghitung rasio kontras WCAG 2.x untuk pasangan token palet trial (Sage / Soft Green /
 * Blush / Light Brown) di scope [data-theme="stationery-gold"].
 * Tanpa dependency. Exit code 1 bila ada pasangan teks yang gagal ambang.
 *
 * Warna ber-opacity ditulis "token@alpha" (mis. "text@0.8") dan dicampur di atas latarnya.
 *
 * Jalankan: node scripts/check-contrast.mjs
 */

// Sinkron dengan --color-* di src/app/globals.css dan src/lib/themePresets.ts
const T = {
  bg: "#F8F8F8",
  surface: "#C8D8B8",
  primary: "#6F8F6B",
  "primary-strong": "#5B7957",
  "primary-hover": "#4E6A4A",
  "primary-ink": "#435A40",
  accent: "#F6C8CF",
  border: "#C9A27A",
  earth: "#6B4F33",
  text: "#2D362C",
  "on-primary": "#F8F8F8",
  white: "#FFFFFF",
  black: "#000000",
};

const NORMAL = 4.5; // teks biasa
const LARGE = 3; // teks besar (>= 24px, atau >= 18.66px tebal) / ikon & batas fungsional / fokus ring

// [foreground, background, ambang, keterangan]
const PAIRS = [
  ["text", "bg", NORMAL, "teks utama di latar halaman"],
  ["text", "surface", NORMAL, "teks utama di kartu soft green"],
  ["text@0.8", "surface", NORMAL, "jadwal & sambutan di kartu (text-wedding-text/80)"],
  ["text@0.8", "bg", NORMAL, "teks sekunder di latar halaman"],
  ["text@0.7", "bg", NORMAL, "placeholder input nama (placeholder:text-wedding-text/70)"],
  ["primary-ink", "bg", NORMAL, "teks/CTA sage kecil di latar halaman"],
  ["primary-ink", "surface", NORMAL, "teks sage kecil di kartu"],
  ["on-primary", "primary-strong", NORMAL, "teks putih di tombol sage"],
  ["on-primary", "primary-hover", NORMAL, "teks putih di tombol saat hover/active"],
  ["earth", "bg", NORMAL, "teks aksen cokelat (label, langkah) di latar halaman"],
  ["earth", "surface", NORMAL, "teks aksen cokelat di kartu"],
  ["text", "accent", NORMAL, "teks di badge blush"],
  ["accent", "text", NORMAL, "teks aksen blush di latar gelap kamera"],
  ["on-primary", "primary-ink@0.85|white", NORMAL, "teks overlay unggah di atas foto putih (terburuk)"],
  ["on-primary", "primary-ink@0.85|black", NORMAL, "teks overlay unggah di atas foto gelap"],
  ["on-primary", "text@0.8|white", NORMAL, "teks di atas backdrop viewer (terburuk)"],
  ["primary-strong", "surface", LARGE, "nama pasangan (script 42px) di kartu"],
  ["primary-strong", "bg", LARGE, "fokus ring / teks besar di latar halaman"],
  ["primary-strong", "surface", LARGE, "fokus ring di kartu"],
];

const NOTES = [
  ["primary", "bg", "Sage #6F8F6B: ikon/garis/dekorasi; tidak dipakai untuk teks kecil"],
  ["on-primary", "primary", "putih di atas #6F8F6B GAGAL AA -> tombol memakai primary-strong #5B7957"],
  ["text", "primary", "teks gelap di atas #6F8F6B juga GAGAL AA"],
  ["primary", "surface", "dekoratif saja"],
  ["border", "bg", "Light Brown: garis/border dekoratif saja"],
  ["border", "surface", "dekoratif saja"],
  ["accent", "bg", "Blush: aksen/badge latar saja, bukan warna teks di latar terang"],
  ["on-primary", "surface", "putih di atas Soft Green GAGAL -> teks di kartu memakai warna gelap"],
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** "token", "token@alpha" (di atas `under`), atau "token@alpha|base". */
function resolve(spec, under) {
  const [colorPart, basePart] = spec.split("|");
  const [name, alphaStr] = colorPart.split("@");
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
console.log("Kontras palet trial (WCAG 2.x)\n");
for (const [fg, bg, min, note] of PAIRS) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(
    `${ok ? "LULUS" : "GAGAL"}  ${`${fg} / ${bg}`.padEnd(40)} ${r.toFixed(2).padStart(5)}:1  (min ${min}:1, ${note})`
  );
}
console.log("\nCatatan (tidak dinilai):");
for (const [fg, bg, note] of NOTES) {
  console.log(`INFO   ${`${fg} / ${bg}`.padEnd(40)} ${ratio(fg, bg).toFixed(2).padStart(5)}:1  ${note}`);
}

if (failed > 0) {
  console.error(`\n${failed} pasangan teks gagal ambang kontras.`);
  process.exit(1);
}
console.log("\nSemua pasangan teks lulus.");
