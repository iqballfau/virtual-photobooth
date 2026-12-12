import type { EventRecord, MemoryRecord } from "@/types/booth";
import { readJsonFile, updateJsonFile } from "./drive";

const CACHE_TTL_MS = Number(process.env.GALLERY_CACHE_TTL_SECONDS ?? 15) * 1000;

let eventsCache: { data: EventRecord[]; expiresAt: number } | null = null;
let eventsInFlight: Promise<EventRecord[]> | null = null;

const memoriesCache = new Map<string, { data: MemoryRecord[]; expiresAt: number }>();
/** Pembacaan memories_db.json yang sedang berjalan per slug (dedup request bersamaan). */
const memoriesInFlight = new Map<string, Promise<MemoryRecord[]>>();
/** Naik setiap kali cache ditulis oleh operasi tulis; mencegah hasil baca lama menimpa data baru. */
const cacheVersion = new Map<string, number>();

/** Index file Drive (foto/audio) -> pemiliknya, dibangun ulang setiap cache memories berubah. */
interface FileIndexEntry {
  slug: string;
  memoryId: string;
  isApproved: boolean;
  /** null untuk file foto; diisi hanya untuk file audio. */
  audioMimeType: string | null;
}
const fileIndex = new Map<string, FileIndexEntry>();
const slugFileIds = new Map<string, string[]>();

/** Satu-satunya pintu penulisan cache memories: perbarui cache + index sekaligus. */
function setMemoriesCache(slug: string, data: MemoryRecord[]) {
  memoriesCache.set(slug, { data, expiresAt: Date.now() + CACHE_TTL_MS });

  for (const id of slugFileIds.get(slug) ?? []) fileIndex.delete(id);
  const ids: string[] = [];
  for (const m of data) {
    if (m.photoDriveId) {
      fileIndex.set(m.photoDriveId, {
        slug,
        memoryId: m.id,
        isApproved: m.isApproved,
        audioMimeType: null,
      });
      ids.push(m.photoDriveId);
    }
    if (m.audioDriveId) {
      fileIndex.set(m.audioDriveId, {
        slug,
        memoryId: m.id,
        isApproved: m.isApproved,
        audioMimeType: m.audioMimeType ?? null,
      });
      ids.push(m.audioDriveId);
    }
  }
  slugFileIds.set(slug, ids);
}

/** Dipanggil oleh operasi tulis setelah DB berhasil diperbarui. */
function commitWrite(slug: string, data: MemoryRecord[]) {
  cacheVersion.set(slug, (cacheVersion.get(slug) ?? 0) + 1);
  setMemoriesCache(slug, data);
}

/** Antrean tulis per eventSlug agar upload bersamaan tidak saling menimpa. */
const writeQueues = new Map<string, Promise<unknown>>();

function enqueueWrite<T>(slug: string, task: () => Promise<T>): Promise<T> {
  const prev = writeQueues.get(slug) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  writeQueues.set(slug, next);
  return next;
}

export async function getEvents(): Promise<EventRecord[]> {
  if (eventsCache && Date.now() < eventsCache.expiresAt) {
    return eventsCache.data;
  }
  if (eventsInFlight) return eventsInFlight;

  const fileId = process.env.GOOGLE_EVENTS_DB_FILE_ID?.trim();
  if (!fileId) throw new Error("GOOGLE_EVENTS_DB_FILE_ID belum diisi di .env.local");

  const p = readJsonFile<EventRecord[]>(fileId)
    .then((data) => {
      eventsCache = { data, expiresAt: Date.now() + CACHE_TTL_MS };
      return data;
    })
    .finally(() => {
      eventsInFlight = null;
    });
  eventsInFlight = p;
  return p;
}

export async function getEventBySlug(slug: string): Promise<EventRecord | null> {
  const events = await getEvents();
  return events.find((e) => e.slug === slug && e.isActive) ?? null;
}

export async function getMemories(event: EventRecord): Promise<MemoryRecord[]> {
  const slug = event.slug;
  const cached = memoriesCache.get(slug);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const running = memoriesInFlight.get(slug);
  if (running) return running;

  const versionAtStart = cacheVersion.get(slug) ?? 0;
  const p = readJsonFile<MemoryRecord[]>(event.memoriesJsonFileId)
    .then((data) => {
      const safeData = Array.isArray(data) ? data : [];
      // Bila ada tulis yang selesai selama pembacaan ini, cache-nya sudah lebih baru: jangan ditimpa.
      if ((cacheVersion.get(slug) ?? 0) === versionAtStart) {
        setMemoriesCache(slug, safeData);
        return safeData;
      }
      return memoriesCache.get(slug)?.data ?? safeData;
    })
    .finally(() => {
      memoriesInFlight.delete(slug);
    });
  memoriesInFlight.set(slug, p);
  return p;
}

/**
 * Cek apakah file Drive terdaftar di database & boleh diakses.
 * - `slugHint` (opsional, dari ?e=<slug>): hanya acara itu yang diperiksa.
 * - Tanpa hint: pakai index O(1); cache acara dimuat ulang (dedup) hanya bila sudah kedaluwarsa.
 * Aturan keamanan tetap: ID di luar database -> tidak diizinkan; item hidden -> hanya admin.
 */
export async function checkFileOwnership(
  fileId: string,
  isAdmin: boolean,
  slugHint?: string
): Promise<{ allowed: boolean; isApproved: boolean; mimeType?: string }> {
  const denied = { allowed: false, isApproved: false };
  const events = await getEvents();
  const activeSlugs = new Set(events.filter((e) => e.isActive).map((e) => e.slug));

  const decide = (entry: FileIndexEntry | undefined) => {
    if (!entry || !activeSlugs.has(entry.slug)) return denied;
    if (!entry.isApproved && !isAdmin) return denied;
    return {
      allowed: true,
      isApproved: entry.isApproved,
      mimeType: entry.audioMimeType ?? undefined,
    };
  };

  if (slugHint) {
    const ev = events.find((e) => e.isActive && e.slug === slugHint);
    if (!ev) return denied;
    await getMemories(ev);
    const entry = fileIndex.get(fileId);
    return entry && entry.slug === slugHint ? decide(entry) : denied;
  }

  // Jalur cepat: file ada di index dan cache acaranya masih segar.
  const known = fileIndex.get(fileId);
  const knownCache = known ? memoriesCache.get(known.slug) : undefined;
  if (known && knownCache && Date.now() < knownCache.expiresAt) {
    return decide(known);
  }

  // Index belum ada / kedaluwarsa: segarkan cache semua acara aktif (dedup in-flight per slug).
  await Promise.all(events.filter((e) => e.isActive).map((e) => getMemories(e)));
  return decide(fileIndex.get(fileId));
}

const lastBackupDate = new Map<string, string>();

async function ensureDailyBackup(event: EventRecord, currentData: MemoryRecord[]) {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  if (lastBackupDate.get(event.slug) === today) return;

  try {
    const { uploadFileToDrive, cleanOldBackups } = await import("./drive");
    const buffer = Buffer.from(JSON.stringify(currentData, null, 2), "utf-8");
    await uploadFileToDrive({
      name: `memories_db.backup-${today}.json`,
      mimeType: "application/json",
      folderId: event.driveFolderId,
      buffer,
    });
    lastBackupDate.set(event.slug, today);
    console.log(`[Backup] Created daily backup for ${event.slug} on ${today}`);
    
    // Cleanup old backups asynchronously
    cleanOldBackups(event.driveFolderId, 7).catch((e) => {
      console.warn(`[Backup] Failed to clean old backups for ${event.slug}:`, e);
    });
  } catch (err) {
    console.error(`[Backup] Failed to create daily backup for ${event.slug}:`, err);
    // Do not throw, backup failure shouldn't block the main flow
  }
}

export async function appendMemory(event: EventRecord, record: MemoryRecord): Promise<MemoryRecord> {
  return enqueueWrite(event.slug, async () => {
    // THROW on read error. Do NOT catch and fallback to [].
    const data = await readJsonFile<MemoryRecord[]>(event.memoriesJsonFileId);
    const current = Array.isArray(data) ? data : [];
    
    await ensureDailyBackup(event, current);
    
    const updated = [record, ...current];
    await updateJsonFile(event.memoriesJsonFileId, updated);
    commitWrite(event.slug, updated);
    return record;
  });
}

export async function updateMemoryApproval(
  event: EventRecord,
  memoryId: string,
  isApproved: boolean
): Promise<MemoryRecord | null> {
  return enqueueWrite(event.slug, async () => {
    const data = await readJsonFile<MemoryRecord[]>(event.memoriesJsonFileId);
    const list = Array.isArray(data) ? data : [];
    const index = list.findIndex((m) => m.id === memoryId);
    if (index === -1) return null;

    list[index] = { ...list[index], isApproved };
    await updateJsonFile(event.memoriesJsonFileId, list);
    commitWrite(event.slug, list);
    return list[index];
  });
}

export async function deleteMemory(event: EventRecord, memoryId: string): Promise<boolean> {
  return enqueueWrite(event.slug, async () => {
    const data = await readJsonFile<MemoryRecord[]>(event.memoriesJsonFileId);
    const list = Array.isArray(data) ? data : [];
    const filtered = list.filter((m) => m.id !== memoryId);
    if (filtered.length === list.length) return false;

    await updateJsonFile(event.memoriesJsonFileId, filtered);
    commitWrite(event.slug, filtered);
    return true;
  });
}