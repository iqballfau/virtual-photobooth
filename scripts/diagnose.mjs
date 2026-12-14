import fs from "fs";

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

async function listRoot() {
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
  const tokenData = await tokenRes.json();
  const rootId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;
  console.log("GOOGLE_DRIVE_ROOT_FOLDER_ID:", rootId);

  const q = `'${rootId}' in parents and trashed = false`;
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,mimeType)`,
    {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    }
  );
  const listData = await listRes.json();
  console.log("Files in root folder:\n", JSON.stringify(listData.files, null, 2));

  if (Array.isArray(listData.files)) {
    for (const folder of listData.files.filter((f) => f.mimeType === "application/vnd.google-apps.folder")) {
      const q2 = `'${folder.id}' in parents and trashed = false`;
      const subRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q2)}&fields=files(id,name,mimeType)`,
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        }
      );
      const subData = await subRes.json();
      console.log(`Files in ${folder.name} (${folder.id}):\n`, JSON.stringify(subData.files, null, 2));
    }
  }
}

listRoot().catch(console.error);
