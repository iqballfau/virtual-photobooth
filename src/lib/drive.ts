/* =====================================================================
 * drive.ts — OAuth2 token cache & Google Drive API v3 (server-only).
 * ===================================================================== */

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

function requireEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) throw new Error(`Environment variable ${name} belum diisi.`);
  return val;
}

export async function getAccessToken(): Promise<string> {
  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt - 60_000) {
    return cachedAccessToken.token;
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: requireEnv("GOOGLE_CLIENT_ID"),
      client_secret: requireEnv("GOOGLE_CLIENT_SECRET"),
      refresh_token: requireEnv("GOOGLE_REFRESH_TOKEN"),
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gagal refresh token Google (${res.status}): ${text}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedAccessToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

async function fetchWithRetry(url: string, init?: RequestInit, retries = 3): Promise<Response> {
  let attempt = 0;
  while (true) {
    attempt++;
    try {
      const res = await fetch(url, init);
      if (res.ok) return res;
      if (attempt < retries && [429, 500, 502, 503, 504].includes(res.status)) {
        const delay = Math.pow(2, attempt) * 1000 + Math.random() * 500;
        console.warn(`[Drive] Fetch error ${res.status}, retrying in ${Math.round(delay)}ms...`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      return res;
    } catch (err) {
      if (attempt < retries) {
        const delay = Math.pow(2, attempt) * 1000 + Math.random() * 500;
        console.warn(`[Drive] Network error, retrying in ${Math.round(delay)}ms...`, err);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      throw err;
    }
  }
}

export async function readJsonFile<T>(fileId: string): Promise<T> {
  const token = await getAccessToken();
  const res = await fetchWithRetry(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal baca file Drive ${fileId} (${res.status}): ${await res.text()}`);
  }
  const text = await res.text();
  if (!text || !text.trim()) {
    // Hanya anggap empty = [] jika benar-benar kosong (0 bytes) dan status 200
    if (res.headers.get("content-length") === "0" || !text) {
      return [] as unknown as T;
    }
  }
  try {
    return JSON.parse(text) as T;
  } catch (err) {
    throw new Error(`Format JSON tidak valid pada file Drive ${fileId}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export async function updateJsonFile(fileId: string, data: unknown): Promise<void> {
  const token = await getAccessToken();
  const res = await fetchWithRetry(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify(data, null, 2),
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal update file Drive ${fileId} (${res.status}): ${await res.text()}`);
  }
}

export async function uploadFileToDrive(params: {
  name: string;
  mimeType: string;
  folderId: string;
  buffer: Buffer;
}): Promise<string> {
  if (!params.folderId || params.folderId.startsWith("<") || params.folderId.endsWith(">")) {
    throw new Error(`ID folder Google Drive tidak valid: "${params.folderId}". Periksa konfigurasi di events_db.json.`);
  }

  const token = await getAccessToken();
  const boundary = `pb_${Date.now()}_${Math.random().toString(36).slice(2)}`;

  const metadata = JSON.stringify({
    name: params.name,
    parents: [params.folderId],
  });

  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
        `--${boundary}\r\nContent-Type: ${params.mimeType}\r\n\r\n`
    ),
    params.buffer,
    Buffer.from(`\r\n--${boundary}--`),
  ]);

  const res = await fetchWithRetry(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Gagal upload file "${params.name}" ke Drive folder "${params.folderId}" (${res.status}): ${errorText}`);
  }

  const { id } = (await res.json()) as { id: string };

  return id;
}

export async function fetchDriveFileStream(fileId: string, options?: { headers?: Record<string, string> }): Promise<Response> {
  const token = await getAccessToken();
  return fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${token}`, ...options?.headers },
      cache: "no-store",
    }
  );
}

export async function deleteDriveFile(fileId: string): Promise<boolean> {
  try {
    const token = await getAccessToken();
    const res = await fetchWithRetry(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch (err) {
    console.warn(`[deleteDriveFile] Failed to delete file ${fileId}:`, err);
    return false;
  }
}

export async function cleanOldBackups(folderId: string, maxKeep = 7): Promise<void> {
  const token = await getAccessToken();
  const query = encodeURIComponent(`'${folderId}' in parents and name contains 'memories_db.backup-' and trashed = false`);
  const listRes = await fetchWithRetry(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,createdTime)&orderBy=createdTime desc`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
  );
  if (!listRes.ok) return;
  const listData = await listRes.json();
  const files = listData.files || [];
  if (files.length <= maxKeep) return;
  
  const toDelete = files.slice(maxKeep);
  for (const file of toDelete) {
    await fetchWithRetry(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(e => console.warn("[Backup] Error deleting old backup:", e));
  }
}