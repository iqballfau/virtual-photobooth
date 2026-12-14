import fs from "fs";
import path from "path";
import { parseArgs } from "util";
import dotenv from "dotenv";

dotenv.config({ path: process.env.ENV_FILE || ".env.trial" });

const { values } = parseArgs({
  options: {
    slug: { type: "string" },
    "include-hidden": { type: "boolean" },
  },
});

const slug = values.slug;
const includeHidden = values["include-hidden"];

if (!slug) {
  console.error("Gunakan: node scripts/export_event.mjs --slug <slug-acara> [--include-hidden]");
  console.error("Contoh:  node scripts/export_event.mjs --slug iqbal-aprilivia");
  process.exit(1);
}

const DRIVE_ROOT = "https://www.googleapis.com/drive/v3";
let tokenCache = "";
let tokenExpires = 0;

async function getAccessToken() {
  if (tokenCache && Date.now() < tokenExpires) return tokenCache;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("Kredensial Google Drive tidak lengkap di .env.trial (atau file ENV_FILE).");
  }
  
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  
  if (!res.ok) throw new Error(`Gagal mendapatkan token: ${res.statusText}`);
  const data = await res.json();
  tokenCache = data.access_token;
  tokenExpires = Date.now() + (data.expires_in - 60) * 1000;
  return tokenCache;
}

async function fetchWithRetry(url, options = {}, retries = 3) {
  for (let i = 0; i < retries; i++) {
    const token = await getAccessToken();
    const res = await fetch(url, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token}` },
    });
    if (res.ok) return res;
    if (res.status === 429 || res.status >= 500) {
      const wait = Math.pow(2, i) * 1000;
      console.log(`[Rate Limit] Menunggu ${wait}ms...`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);
  }
  throw new Error("Maksimal retry tercapai.");
}

async function downloadFile(fileId, destPath) {
  if (fs.existsSync(destPath)) {
    console.log(`  - Melewati: ${path.basename(destPath)} (sudah ada)`);
    return;
  }
  
  const res = await fetchWithRetry(`${DRIVE_ROOT}/files/${fileId}?alt=media`);
  const buf = await res.arrayBuffer();
  fs.writeFileSync(destPath, Buffer.from(buf));
  console.log(`  - Diunduh: ${path.basename(destPath)}`);
  
  // Rate limit Drive 10 req/detik
  await new Promise(r => setTimeout(r, 200));
}

async function main() {
  console.log(`Memulai ekspor acara: ${slug}`);
  const eventsDbId = process.env.GOOGLE_EVENTS_DB_FILE_ID;
  if (!eventsDbId) throw new Error("GOOGLE_EVENTS_DB_FILE_ID belum diatur.");
  
  const eventsRes = await fetchWithRetry(`${DRIVE_ROOT}/files/${eventsDbId}?alt=media`);
  const events = await eventsRes.json();
  const event = events.find(e => e.slug === slug);
  if (!event) throw new Error(`Acara dengan slug ${slug} tidak ditemukan.`);
  
  const memoriesRes = await fetchWithRetry(`${DRIVE_ROOT}/files/${event.memoriesJsonFileId}?alt=media`);
  const memories = await memoriesRes.json();
  
  const baseDir = path.join(process.cwd(), "export", slug);
  const photosDir = path.join(baseDir, "photos");
  const audiosDir = path.join(baseDir, "audios");
  
  fs.mkdirSync(photosDir, { recursive: true });
  fs.mkdirSync(audiosDir, { recursive: true });
  
  const manifestPath = path.join(baseDir, "manifest.csv");
  const csvStream = fs.createWriteStream(manifestPath);
  csvStream.write("ID,GuestName,CreatedAt,Status,PhotoFile,AudioFile\n");
  
  let count = 0;
  for (const memory of memories) {
    if (!memory.isApproved && !includeHidden) continue;
    count++;
    
    const safeName = memory.guestName.replace(/[^a-zA-Z0-9_-]/g, "_");
    const dateStr = memory.createdAt.replace(/[:.]/g, "-");
    const baseName = `${dateStr}_${safeName}_${memory.id}`;
    
    let photoName = "";
    if (memory.photoDriveId) {
      photoName = `${baseName}.jpg`;
      await downloadFile(memory.photoDriveId, path.join(photosDir, photoName));
    }
    
    let audioName = "";
    if (memory.audioDriveId) {
      const ext = memory.audioMimeType ? memory.audioMimeType.split("/")[1].replace("x-", "").replace("mp4", "m4a") : "wav";
      audioName = `${baseName}.${ext}`;
      await downloadFile(memory.audioDriveId, path.join(audiosDir, audioName));
    }
    
    const status = memory.isApproved ? "Approved" : "Hidden";
    csvStream.write(`${memory.id},"${memory.guestName}",${memory.createdAt},${status},${photoName},${audioName}\n`);
  }
  
  csvStream.end();
  console.log(`\nEkspor selesai! ${count} kenangan disimpan di ./export/${slug}/`);
}

main().catch(err => {
  console.error("Fatal Error:", err.message);
  process.exit(1);
});
