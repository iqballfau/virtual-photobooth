/**
 * scripts/fix_events_db.mjs
 * Memperbarui entri acara TRIAL "aprilivia-iqbal" di events_db.json trial (Google Drive).
 * Membaca kredensial dari .env.trial (atau ENV_FILE) — jangan arahkan ke events_db.json produksi.
 *
 * Default: DRY-RUN (hanya menampilkan hasil). Tambahkan --apply untuk menyimpan.
 *
 * Contoh:
 *   node scripts/fix_events_db.mjs
 *   node scripts/fix_events_db.mjs --apply \
 *     --drive-folder <id> --photos-folder <id> --audios-folder <id> --memories-file <id>
 *   # Mengganti slug entri lama (mis. acara template) menjadi aprilivia-iqbal:
 *   node scripts/fix_events_db.mjs --rename-from <slug-lama> --apply
 *
 * Catatan: ID folder Drive TIDAK diisi otomatis. Gunakan folder/memories.json
 * baru agar kenangan acara lain tidak ikut tampil di galeri.
 */
import fs from "fs";
import { parseArgs } from "util";

const SLUG = "aprilivia-iqbal";
// Sinkron dengan docs/EVENT_APRILIVIA_IQBAL.trial.json (tanpa ID folder).
const EVENT_FIELDS = {
  slug: SLUG,
  title: "Wedding Memories: Aprilivia & Iqbal",
  eventDate: "MINGGU, 10 JANUARI 2027",
  quote: "Terima kasih telah menjadi bagian dari perjalanan kami, meski dari kejauhan.",
  coverImageUrl: "/images/cover-default.jpg",
  isActive: true,
  themePreset: "stationery-gold",
  coupleShortName: "Aprilivia & Iqbal",
  coupleFullNames: "Aprilivia Ipara Suryana & Iqbal Fauzan",
  eventLabel: "PERNIKAHAN INTIMATE",
  location: "GARUT",
  schedule: "Akad Nikah: 08.00 - 10.00 WIB",
  welcomeMessage:
    "Pernikahan kami digelar secara intimate, hanya bersama keluarga inti. " +
    "Kehadiranmu tetap terasa dekat lewat foto dan pesan suara yang kamu titipkan di sini.",
};

const { values } = parseArgs({
  options: {
    apply: { type: "boolean" },
    "rename-from": { type: "string" },
    "drive-folder": { type: "string" },
    "photos-folder": { type: "string" },
    "audios-folder": { type: "string" },
    "memories-file": { type: "string" },
  },
});

const envContent = fs.readFileSync(process.env.ENV_FILE || ".env.trial", "utf-8");
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const idx = trimmed.indexOf("=");
  if (idx !== -1) {
    const k = trimmed.slice(0, idx).trim();
    const v = trimmed.slice(idx + 1).trim();
    process.env[k] = v;
  }
}

async function fixEventsDb() {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN || "",
      grant_type: "refresh_token",
    }),
  });
  const { access_token } = await tokenRes.json();
  const fileId = process.env.GOOGLE_EVENTS_DB_FILE_ID;

  // 1. Baca events_db.json saat ini
  const readRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  const events = await readRes.json();

  // 2. Cari entri target (atau entri lama yang akan di-rename)
  const sourceSlug = values["rename-from"] || SLUG;
  const ev = events.find((e) => e.slug === sourceSlug);
  if (!ev) {
    console.error(`Entri dengan slug "${sourceSlug}" tidak ditemukan. Slug yang ada:`, events.map((e) => e.slug));
    process.exit(1);
  }
  if (sourceSlug !== SLUG && events.some((e) => e.slug === SLUG)) {
    console.error(`Slug "${SLUG}" sudah ada; hapus/ubah salah satu entri secara manual.`);
    process.exit(1);
  }

  Object.assign(ev, EVENT_FIELDS);
  if (values["drive-folder"]) ev.driveFolderId = values["drive-folder"];
  if (values["photos-folder"]) ev.photosFolderId = values["photos-folder"];
  if (values["audios-folder"]) ev.audiosFolderId = values["audios-folder"];
  if (values["memories-file"]) ev.memoriesJsonFileId = values["memories-file"];

  console.log("Entri setelah diperbarui:", JSON.stringify(ev, null, 2));
  if (!values.apply) {
    console.log("\nDRY-RUN: tidak ada yang disimpan. Jalankan ulang dengan --apply untuk menyimpan.");
    return;
  }

  // 3. Simpan kembali ke Google Drive
  const patchRes = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${access_token}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify(events, null, 2),
    }
  );

  if (!patchRes.ok) {
    console.error("Patch failed:", patchRes.status, await patchRes.text());
  } else {
    console.log("Berhasil memperbarui events_db.json di Google Drive.");
  }
}

fixEventsDb().catch(console.error);
