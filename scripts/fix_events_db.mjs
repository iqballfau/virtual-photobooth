import fs from "fs";

const envContent = fs.readFileSync(".env.local", "utf-8");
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

  // 1. Read current events_db.json
  const readRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  const events = await readRes.json();
  console.log("Current events_db:", events);

  // 2. Update placeholders with actual IDs
  for (const ev of events) {
    if (ev.slug === "fatimah-naufal") {
      ev.driveFolderId = "1IB3iwMFN1gjYIpcTy1PPiqVdDgb3tN45";
      ev.photosFolderId = "1ZjVRPNbd-Chx4alCCNfwByzf_EIp7iP5";
      ev.audiosFolderId = "1xOYjubKZnMyab1ZlnDMzyKNEoyP7NBvA";
      ev.memoriesJsonFileId = "1qRmc3f9U2fuKqVaZ-8_9k0TaF6aD_Svt";
    }
  }

  // 3. Save back to Google Drive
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
    console.log("Successfully updated events_db.json on Google Drive!");
    const updated = await patchRes.json();
    console.log("Updated response:", updated);
  }
}

fixEventsDb().catch(console.error);
