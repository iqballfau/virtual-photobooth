/**
 * scripts/revoke_public.mjs
 * Mencabut permission "anyone" (anyone with link) dari semua foto & audio yang terdaftar
 * di memories_db.json setiap acara. Untuk file lama yang dulu di-upload dengan makePublic.
 *
 * TIDAK dijalankan otomatis. Jalankan manual dari root repo:
 *   node scripts/revoke_public.mjs --dry-run   # hanya melaporkan, tidak mengubah apa pun
 *   node scripts/revoke_public.mjs             # benar-benar mencabut permission
 *
 * Membutuhkan .env.trial / ENV_FILE (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN,
 * GOOGLE_EVENTS_DB_FILE_ID). Tidak ada nilai rahasia yang dicetak.
 */
import fs from "fs";

const DRY_RUN = process.argv.includes("--dry-run");

const envContent = fs.readFileSync(process.env.ENV_FILE || ".env.trial", "utf-8");
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const idx = trimmed.indexOf("=");
  if (idx !== -1) {
    process.env[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
  }
}

const DRIVE = "https://www.googleapis.com/drive/v3";

async function getToken() {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN || "",
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Gagal refresh token Google (${res.status}).`);
  return (await res.json()).access_token;
}

async function readJson(token, fileId) {
  const res = await fetch(`${DRIVE}/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Gagal baca file ${fileId} (${res.status}).`);
  const text = await res.text();
  return text.trim() ? JSON.parse(text) : [];
}

async function revokeAnyone(token, fileId) {
  const listRes = await fetch(
    `${DRIVE}/files/${encodeURIComponent(fileId)}/permissions?fields=permissions(id,type,role)`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!listRes.ok) return { status: "error", detail: `list ${listRes.status}` };

  const { permissions = [] } = await listRes.json();
  const anyone = permissions.filter((p) => p.type === "anyone");
  if (anyone.length === 0) return { status: "clean" };
  if (DRY_RUN) return { status: "would-revoke", count: anyone.length };

  for (const perm of anyone) {
    const del = await fetch(
      `${DRIVE}/files/${encodeURIComponent(fileId)}/permissions/${encodeURIComponent(perm.id)}`,
      { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }
    );
    if (!del.ok) return { status: "error", detail: `delete ${del.status}` };
  }
  return { status: "revoked", count: anyone.length };
}

async function main() {
  console.log(DRY_RUN ? "[revoke_public] MODE DRY-RUN (tidak ada perubahan)\n" : "[revoke_public] Mencabut permission 'anyone'...\n");
  const token = await getToken();

  const eventsFileId = process.env.GOOGLE_EVENTS_DB_FILE_ID;
  if (!eventsFileId) throw new Error("GOOGLE_EVENTS_DB_FILE_ID belum diisi.");
  const events = await readJson(token, eventsFileId);

  const totals = { clean: 0, revoked: 0, "would-revoke": 0, error: 0 };
  for (const ev of events) {
    if (!ev.memoriesJsonFileId) continue;
    const memories = await readJson(token, ev.memoriesJsonFileId);
    const ids = [];
    for (const m of Array.isArray(memories) ? memories : []) {
      if (m.photoDriveId) ids.push(m.photoDriveId);
      if (m.audioDriveId) ids.push(m.audioDriveId);
    }
    console.log(`Acara "${ev.slug}": ${ids.length} file terdaftar`);

    for (const id of ids) {
      const r = await revokeAnyone(token, id);
      totals[r.status]++;
      if (r.status !== "clean") {
        console.log(`  ${id}: ${r.status}${r.count ? ` (${r.count})` : ""}${r.detail ? ` — ${r.detail}` : ""}`);
      }
    }
  }

  console.log("\nRingkasan:", JSON.stringify(totals));
  if (totals.error > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error("[revoke_public] GAGAL:", err.message);
  process.exit(1);
});
