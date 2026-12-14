/**
 * scripts/generate_event_assets.mjs
 * Membuat ulang aset statis untuk TRIAL (palet Sage, Soft Green, Blush, Light Brown):
 *   public/frames/frame-2strip-1080x1620.png
 *   public/frames/frame-3strip-1080x1920.png
 *   public/frames/frame-single-1080x1350.png
 *   public/images/cover-default.jpg          (800x1000, JPEG progresif)
 *   public/images/og-aprilivia-iqbal.jpg     (1200x630, preview WhatsApp/OpenGraph)
 *
 * - Geometri slot WAJIB sama dengan src/lib/frameConfig.ts. Slot dibiarkan
 *   transparan penuh (alpha 0) dan semua garis/ornamen/teks berjarak >= 8 px dari tepi slot.
 * - Teks dirender oleh sharp (Pango) dengan font OFL yang dibundel di scripts/fonts/
 *   (Great Vibes, Cormorant Garamond) agar hasil sama di mesin mana pun. Tanpa dependency baru.
 * - Ornamen digambar sebagai SVG (dirender librsvg bawaan sharp).
 *
 * Jalankan: node scripts/generate_event_assets.mjs
 * Lalu:     node scripts/verify_frames.mjs
 */
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const FONT_DIR = path.join(ROOT, "scripts", "fonts");
const FONTS = {
  script: { file: path.join(FONT_DIR, "GreatVibes-Regular.ttf"), family: "Great Vibes" },
  serif: { file: path.join(FONT_DIR, "CormorantGaramond-VF.ttf"), family: "Cormorant Garamond SemiBold" },
};

// Palet "Classic Intimate Wedding Stationery" (sinkron dengan src/lib/themePresets.ts dan --rgb-* di globals.css)
const C = {
  paper: "#F6F3ED", // Ivory: kertas bingkai & latar OG
  primary: "#A8B59A", // Sage: garis luar (aksen daun)
  primaryStrong: "#8B735B", // Mocha: nama pasangan (teks besar)
  primaryInk: "#556B4D", // Olive: tanggal & lokasi
  accent: "#F2C7C4", // Blush: aksen di atas olive (cover)
  border: "#BFAF9D", // Taupe: garis dalam, ornamen, "&"
  earth: "#6B4F3B", // Brown: label teks
  text: "#6B4F3B", // Brown: teks isi
  onPrimary: "#FFFFFF", // teks di atas olive (cover)
  coverBg: "#556B4D", // Olive: latar cover
};

const TEXT = {
  coupleFirst: "Aprilivia",
  coupleSecond: "Iqbal",
  coupleFull: "Aprilivia Ipara Suryana & Iqbal Fauzan",
  label: "INTIMATE WEDDING",
  date: "10 Januari 2027",
  location: "Garut",
  dateUpper: "10 JANUARI 2027",
  locationUpper: "GARUT",
};

// Sinkron dengan src/lib/frameConfig.ts (JANGAN diubah di sini tanpa mengubah frameConfig.ts)
const FRAMES = [
  {
    file: "frame-2strip-1080x1620.png",
    w: 1080,
    h: 1620,
    slots: [
      { x: 110, y: 190, width: 860, height: 560 },
      { x: 110, y: 790, width: 860, height: 560 },
    ],
  },
  {
    file: "frame-3strip-1080x1920.png",
    w: 1080,
    h: 1920,
    slots: [
      { x: 140, y: 160, width: 800, height: 470 },
      { x: 140, y: 660, width: 800, height: 470 },
      { x: 140, y: 1160, width: 800, height: 470 },
    ],
  },
  {
    file: "frame-single-1080x1350.png",
    w: 1080,
    h: 1350,
    slots: [{ x: 90, y: 150, width: 900, height: 960 }],
  },
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ------------------------------ Teks (Pango) ------------------------------ */

/** Render markup Pango menjadi PNG RGBA yang dipangkas ke tinta; kembalikan buffer + ukuran. */
async function text(markup, font, size) {
  const buf = await sharp({
    text: { text: markup, font: `${FONTS[font].family} ${size}`, fontfile: FONTS[font].file, rgba: true, dpi: 72 },
  })
    .png()
    .toBuffer();
  const { width, height } = await sharp(buf).metadata();
  return { buf, w: width, h: height };
}

const span = (color, s, extra = "") => `<span foreground="${color}"${extra}>${esc(s)}</span>`;
const LNUM = ' font_features="lnum"';
const spacing = (pt) => ` letter_spacing="${Math.round(pt * 1024)}"`;

/** Nama panggilan (script) dengan "&" berwarna aksen. */
const coupleMarkup = (nameColor, ampColor) =>
  span(nameColor, `${TEXT.coupleFirst} `) + span(ampColor, "&") + span(nameColor, ` ${TEXT.coupleSecond}`);

/* ------------------------------ Ornamen (SVG) ------------------------------ */

// Ranting daun yang sama dengan BotanicalDivider (viewBox 200x20; sisi kiri 6..86).
const BRANCH =
  "M6 10H86M20 10Q24 4 31 4Q28 9 20 10M34 10Q38 16 45 16Q42 11 34 10" +
  "M48 10Q52 4 59 4Q56 9 48 10M62 10Q66 16 73 16Q70 11 62 10";

/** Pemisah botani simetris berpusat di (cx, cy) dengan lebar `width`. */
function divider(cx, cy, width, color, strokePx = 2) {
  const s = width / 200;
  const sw = (strokePx / s).toFixed(3);
  return `<g transform="translate(${cx - width / 2} ${cy - 10 * s}) scale(${s})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round">
    <path d="${BRANCH}"/><path d="${BRANCH}" transform="matrix(-1 0 0 1 200 0)"/>
    <path d="M100 4.5L105.5 10L100 15.5L94.5 10Z"/>
    <circle cx="100" cy="10" r="1.6" fill="${color}" stroke="none"/>
    <circle cx="90" cy="10" r="1" fill="${color}" stroke="none"/><circle cx="110" cy="10" r="1" fill="${color}" stroke="none"/>
  </g>`;
}

/** Setengah ranting (kiri atau kanan) yang ujung dalamnya berakhir di x = innerX. */
function sprig(innerX, cy, len, color, side, strokePx = 2) {
  const s = len / 80; // panjang ranting kiri = 80 unit (6..86)
  const sw = (strokePx / s).toFixed(3);
  const t =
    side === "left"
      ? `translate(${innerX - 86 * s} ${cy - 10 * s}) scale(${s})`
      : `translate(${innerX + 86 * s} ${cy - 10 * s}) scale(${-s} ${s})`;
  return `<g transform="${t}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"><path d="${BRANCH}"/></g>`;
}

/** Double-line border dengan sudut notched klasik (seperti StationeryCard). */
function doubleBorder(w, h, { outer, inner, outerInset = 24, innerInset = 36, outerW = 3, innerW = 2 }) {
  const o = outerInset + outerW / 2;
  const i = innerInset + innerW / 2;
  const r = 22; // radius lekuk sudut garis luar
  // Garis luar dengan sudut cekung (notched)
  const outerPath =
    `M${o + r} ${o} H${w - o - r} A${r} ${r} 0 0 0 ${w - o} ${o + r} V${h - o - r} ` +
    `A${r} ${r} 0 0 0 ${w - o - r} ${h - o} H${o + r} A${r} ${r} 0 0 0 ${o} ${h - o - r} ` +
    `V${o + r} A${r} ${r} 0 0 0 ${o + r} ${o} Z`;
  const d = 9; // belah ketupat di kantong sudut
  const diamonds = [
    [o + 9, o + 9],
    [w - o - 9, o + 9],
    [w - o - 9, h - o - 9],
    [o + 9, h - o - 9],
  ]
    .map(([x, y]) => `<path d="M${x} ${y - d / 2}L${x + d / 2} ${y}L${x} ${y + d / 2}L${x - d / 2} ${y}Z" fill="${inner}"/>`)
    .join("");
  return `<path d="${outerPath}" fill="none" stroke="${outer}" stroke-width="${outerW}"/>
    <rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" fill="none" stroke="${inner}" stroke-width="${innerW}"/>
    ${diamonds}`;
}

/* --------------------------------- Bingkai -------------------------------- */

const SLOT_GAP = 10; // jarak garis tepi slot (light brown) dari tepi slot (aturan: >= 8 px)

async function buildFrame(frame) {
  const { w, h, slots } = frame;
  const holes = slots.map(({ x, y, width, height }) => `M${x} ${y}H${x + width}V${y + height}H${x}Z`).join(" ");
  const slotLines = slots
    .map(
      ({ x, y, width, height }) =>
        `<rect x="${x - SLOT_GAP}" y="${y - SLOT_GAP}" width="${width + 2 * SLOT_GAP}" height="${height + 2 * SLOT_GAP}" fill="none" stroke="${C.border}" stroke-width="1.5"/>`
    )
    .join("");

  const innerTop = 38; // tepi dalam garis dalam border
  const topBandMid = Math.round((innerTop + slots[0].y - SLOT_GAP) / 2);
  const last = slots[slots.length - 1];
  const bottomTop = last.y + last.height + SLOT_GAP;
  const bottomBottom = h - innerTop;

  // Teks
  const dateT = await text(
    span(C.primaryInk, `${TEXT.date}`, LNUM + spacing(1)) + span(C.border, "   •   ") + span(C.primaryInk, TEXT.location, spacing(1)),
    "serif",
    56 // kapital/angka ~37 px (syarat >= 28 px pada lebar 1080)
  );
  const nameT = await text(coupleMarkup(C.primaryStrong, C.border), "script", 112);

  const dividerH = 26;
  const groupH = nameT.h + 16 + dividerH;
  const groupTop = Math.round(bottomTop + (bottomBottom - bottomTop - groupH) / 2);
  const dateLeft = Math.round((w - dateT.w) / 2);
  const dateTop = Math.round(topBandMid - dateT.h / 2);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <path fill="${C.paper}" fill-rule="evenodd" d="M0 0H${w}V${h}H0Z ${holes}"/>
    ${doubleBorder(w, h, { outer: C.primary, inner: C.border })}
    ${slotLines}
    ${sprig(dateLeft - 22, topBandMid, 150, C.border, "left")}
    ${sprig(dateLeft + dateT.w + 22, topBandMid, 150, C.border, "right")}
    ${divider(w / 2, groupTop + nameT.h + 16 + dividerH / 2, 300, C.border)}
  </svg>`;

  const out = path.join(ROOT, "public", "frames", frame.file);
  await sharp(Buffer.from(svg))
    .composite([
      { input: dateT.buf, left: dateLeft, top: dateTop },
      { input: nameT.buf, left: Math.round((w - nameT.w) / 2), top: groupTop },
    ])
    .png({ compressionLevel: 9, palette: false })
    .toFile(out);
  return out;
}

/* ------------------------------ Kartu (cover/OG) ------------------------------ */

/**
 * Susunan teks undangan bertumpuk di tengah kanvas.
 * items: [{ t: {buf,w,h} } | { gap } | { divider: width }]
 */
async function stackedCard({ w, h, bg, border, items, out, jpeg }) {
  const heights = items.map((it) => (it.t ? it.t.h : it.gap ?? 26));
  const total = heights.reduce((a, b) => a + b, 0);
  let y = Math.round((h - total) / 2);
  const comps = [];
  let ornaments = "";
  items.forEach((it, i) => {
    if (it.t) comps.push({ input: it.t.buf, left: Math.round((w - it.t.w) / 2), top: y });
    if (it.divider) ornaments += divider(w / 2, y + 13, it.divider, it.color);
    y += heights[i];
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" fill="${bg}"/>
    ${doubleBorder(w, h, border)}
    ${ornaments}
  </svg>`;
  await sharp(Buffer.from(svg)).composite(comps).jpeg(jpeg).toFile(out);
  return out;
}

async function buildCover() {
  const w = 800, h = 1000;
  const items = [
    { t: await text(span(C.accent, TEXT.label, spacing(6)), "serif", 26) },
    { gap: 22 },
    { divider: 260, color: C.accent, gap: 26 },
    { gap: 26 },
    { t: await text(coupleMarkup(C.onPrimary, C.accent), "script", 96) },
    { gap: 20 },
    { t: await text(span(C.onPrimary, TEXT.coupleFull), "serif", 30) },
    { gap: 40 },
    { t: await text(span(C.accent, TEXT.dateUpper, LNUM + spacing(2.5)), "serif", 28) },
    { gap: 14 },
    { t: await text(span(C.accent, TEXT.locationUpper, spacing(5)), "serif", 26) },
  ];
  return stackedCard({
    w,
    h,
    bg: C.coverBg,
    border: { outer: C.accent, inner: C.accent, outerInset: 28, innerInset: 42, outerW: 3, innerW: 1.5 },
    items,
    out: path.join(ROOT, "public", "images", "cover-default.jpg"),
    jpeg: { quality: 86, progressive: true, mozjpeg: true, chromaSubsampling: "4:4:4" },
  });
}

async function buildOg() {
  const w = 1200, h = 630;
  const items = [
    { t: await text(span(C.earth, TEXT.label, spacing(6)), "serif", 26) },
    { gap: 16 },
    { divider: 260, color: C.border, gap: 26 },
    { gap: 18 },
    { t: await text(coupleMarkup(C.primaryStrong, C.border), "script", 110) },
    { gap: 16 },
    { t: await text(span(C.text, TEXT.coupleFull), "serif", 34) },
    { gap: 26 },
    {
      t: await text(
        span(C.primaryInk, TEXT.dateUpper, LNUM + spacing(2.5)) + span(C.border, "   •   ") + span(C.primaryInk, TEXT.locationUpper, spacing(2.5)),
        "serif",
        28
      ),
    },
  ];
  return stackedCard({
    w,
    h,
    bg: C.paper,
    border: { outer: C.primary, inner: C.border, outerInset: 24, innerInset: 36, outerW: 3, innerW: 2 },
    items,
    out: path.join(ROOT, "public", "images", "og-aprilivia-iqbal.jpg"),
    jpeg: { quality: 86, progressive: true, mozjpeg: true, chromaSubsampling: "4:4:4" },
  });
}

/* ---------------------------------- Main ---------------------------------- */

for (const frame of FRAMES) {
  console.log("OK", path.relative(ROOT, await buildFrame(frame)));
}
console.log("OK", path.relative(ROOT, await buildCover()));
console.log("OK", path.relative(ROOT, await buildOg()));
