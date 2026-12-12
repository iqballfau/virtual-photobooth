/**
 * scripts/generate_event_assets.mjs
 * Membuat ulang PNG bingkai (public/frames) dan foto cover default
 * (public/images/cover-default.jpg) dengan teks acara terbaru.
 *
 * Geometri slot WAJIB sama dengan src/lib/frameConfig.ts. Area slot dibuat
 * transparan (inset 2px dari garis tepi) persis seperti bingkai sebelumnya.
 *
 * Jalankan: node scripts/generate_event_assets.mjs
 */
import path from "node:path";
import sharp from "sharp";

const EVENT = {
  couple: "Iqbal & Aprilivia",
  date: "10 JANUARI 2027",
  location: "GARUT",
};

const COLORS = { paper: "#F6EFE8", maroon: "#5C161D" };
const SERIF = "'Liberation Serif', 'DejaVu Serif', Georgia, serif";

// Sinkron dengan src/lib/frameConfig.ts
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

function frameSvg({ w, h, slots }) {
  const inset = 2;
  // Latar kertas dengan lubang transparan di setiap slot (evenodd).
  const holes = slots
    .map(({ x, y, width, height }) => {
      const x0 = x + inset, y0 = y + inset, x1 = x + width - inset, y1 = y + height - inset;
      return `M${x0},${y0} H${x1} V${y1} H${x0} Z`;
    })
    .join(" ");
  const outlines = slots
    .map(({ x, y, width, height }) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="${COLORS.maroon}" stroke-width="4"/>`)
    .join("");
  const footer = `${EVENT.couple}  •  ${EVENT.date}  •  ${EVENT.location}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <path fill="${COLORS.paper}" fill-rule="evenodd" d="M0,0 H${w} V${h} H0 Z ${holes}"/>
  <rect x="24.5" y="24.5" width="${w - 48}" height="${h - 48}" fill="none" stroke="${COLORS.maroon}" stroke-width="6"/>
  ${outlines}
  <text x="${w / 2}" y="105" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="48" letter-spacing="2" fill="${COLORS.maroon}">WEDDING MEMORIES</text>
  <text x="${w / 2}" y="${h - 89}" text-anchor="middle" font-family="${SERIF}" font-size="34" letter-spacing="1" fill="${COLORS.maroon}">${esc(footer)}</text>
</svg>`;
}

function coverSvg() {
  const w = 800, h = 1000;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${COLORS.maroon}"/>
  <rect x="30" y="30" width="${w - 60}" height="${h - 60}" fill="none" stroke="${COLORS.paper}" stroke-width="8"/>
  <text x="${w / 2}" y="400" text-anchor="middle" font-family="${SERIF}" font-size="24" letter-spacing="6" fill="${COLORS.paper}" opacity="0.85">THE INTIMATE WEDDING OF</text>
  <text x="${w / 2}" y="490" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="76" fill="${COLORS.paper}">${esc(EVENT.couple)}</text>
  <text x="${w / 2}" y="560" text-anchor="middle" font-family="${SERIF}" font-size="30" letter-spacing="2" fill="${COLORS.paper}">${EVENT.date}</text>
  <text x="${w / 2}" y="605" text-anchor="middle" font-family="${SERIF}" font-size="24" letter-spacing="6" fill="${COLORS.paper}" opacity="0.85">${EVENT.location}</text>
</svg>`;
}

const root = process.cwd();

for (const frame of FRAMES) {
  const out = path.join(root, "public", "frames", frame.file);
  await sharp(Buffer.from(frameSvg(frame))).png({ compressionLevel: 9 }).toFile(out);
  console.log("OK", path.relative(root, out));
}

const coverOut = path.join(root, "public", "images", "cover-default.jpg");
await sharp(Buffer.from(coverSvg())).jpeg({ quality: 90 }).toFile(coverOut);
console.log("OK", path.relative(root, coverOut));
