/**
 * scripts/check-contrast.mjs
 * Menghitung rasio kontras WCAG 2.x untuk pasangan token tema "stationery-gold".
 * Tanpa dependency. Exit code 1 bila ada pasangan teks yang gagal ambang.
 *
 * Jalankan: node scripts/check-contrast.mjs
 */

// Sinkron dengan --wedding-* di src/app/globals.css dan src/lib/themePresets.ts
const T = {
  maroon: "#5C161D",
  "maroon-deep": "#430E14",
  cream: "#F8F4EE",
  linen: "#EFE9E0",
  gold: "#C69C45",
  "gold-soft": "#E0BE74",
  "gold-deep": "#84621D",
  ink: "#2A1215",
};

const NORMAL = 4.5; // teks biasa
const LARGE = 3; // teks besar / ikon & batas fungsional

// [foreground, background, ambang, keterangan]
const PAIRS = [
  ["ink", "cream", NORMAL, "teks utama di kartu"],
  ["ink", "linen", NORMAL, "teks utama di latar halaman"],
  ["maroon", "cream", NORMAL, "teks/CTA maroon di kartu"],
  ["cream", "maroon", NORMAL, "teks di tombol/kartu maroon"],
  ["cream", "maroon-deep", NORMAL, "teks tombol saat hover/active"],
  ["gold-soft", "maroon", NORMAL, "aksen teks di atas maroon"],
  ["gold-deep", "cream", NORMAL, "teks/ikon emas di kartu"],
  ["gold-deep", "linen", NORMAL, "teks/ikon emas di latar halaman"],
];

const NOTES = [
  ["gold", "cream", "dekoratif saja (garis/ornamen, bukan teks/ikon/fokus ring)"],
  ["gold", "linen", "dekoratif saja"],
];

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

let failed = 0;
console.log("Kontras token tema stationery-gold (WCAG 2.x)\n");
for (const [fg, bg, min, note] of PAIRS) {
  const r = ratio(T[fg], T[bg]);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(
    `${ok ? "LULUS" : "GAGAL"}  ${`${fg} / ${bg}`.padEnd(24)} ${r.toFixed(2).padStart(5)}:1  (min ${min}:1, ${note})`
  );
}
console.log("\nCatatan (tidak dinilai):");
for (const [fg, bg, note] of NOTES) {
  console.log(`INFO   ${`${fg} / ${bg}`.padEnd(24)} ${ratio(T[fg], T[bg]).toFixed(2).padStart(5)}:1  ${note}`);
}

if (failed > 0) {
  console.error(`\n${failed} pasangan teks gagal ambang kontras.`);
  process.exit(1);
}
console.log("\nSemua pasangan teks lulus.");
