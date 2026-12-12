import { NextRequest, NextResponse } from "next/server";
import { uploadFileToDrive, deleteDriveFile } from "@/lib/drive";
import { appendMemory, getEventBySlug } from "@/lib/driveDb";
import { requireFrame } from "@/lib/frameConfig";
import { sanitizeGuestName } from "@/lib/uploadClient";
import { ClientError, publicError } from "@/lib/publicError";
import type { MemoryRecord } from "@/types/booth";
import crypto from "node:crypto";

const MAX_PHOTO_BYTES = Number(process.env.MAX_PHOTO_BYTES ?? 2_097_152);
const MAX_AUDIO_BYTES = Number(process.env.MAX_AUDIO_BYTES ?? 5_242_880);
const MAX_AUDIO_SECONDS = Number(process.env.MAX_AUDIO_SECONDS ?? 30);
const RATE_LIMIT_MAX = Number(process.env.UPLOAD_RATE_LIMIT_MAX ?? 60);
const RATE_LIMIT_WINDOW_MS = Number(process.env.UPLOAD_RATE_LIMIT_WINDOW_SEC ?? 300) * 1000;
const DEVICE_LIMIT_MAX = 3;

const rateLimitMap = new Map<string, number[]>();
const deviceLimitMap = new Map<string, number[]>();
const idempotencyMap = new Map<string, { memory: MemoryRecord; timestamp: number }>();
const inFlightMap = new Map<string, Promise<UploadResult>>();

/** Hasil mentah handler; tiap request membangun NextResponse-nya sendiri (Response hanya bisa dibaca sekali). */
interface UploadResult {
  status: number;
  body: { memory: MemoryRecord } | { error: string };
}

const MAX_BODY_BYTES = MAX_PHOTO_BYTES + MAX_AUDIO_BYTES + 512 * 1024;

const AUDIO_EXT_BY_MIME: Record<string, string> = {
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
};

function isValidWav(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.toString("latin1", 0, 4) === "RIFF" &&
    buf.toString("latin1", 8, 12) === "WAVE"
  );
}

function cleanupMaps() {
  const now = Date.now();
  for (const [key, hits] of rateLimitMap.entries()) {
    const valid = hits.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (valid.length === 0) rateLimitMap.delete(key);
    else rateLimitMap.set(key, valid);
  }
  for (const [key, hits] of deviceLimitMap.entries()) {
    const valid = hits.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (valid.length === 0) deviceLimitMap.delete(key);
    else deviceLimitMap.set(key, valid);
  }
  for (const [key, val] of idempotencyMap.entries()) {
    if (now - val.timestamp > 3600_000) {
      idempotencyMap.delete(key);
    }
  }
  if (idempotencyMap.size > 500) {
    const sorted = Array.from(idempotencyMap.entries()).sort((a, b) => a[1].timestamp - b[1].timestamp);
    for (let i = 0; i < sorted.length - 500; i++) {
      idempotencyMap.delete(sorted[i][0]);
    }
  }
}
setInterval(cleanupMaps, 60_000);

function formatTimestamp(d: Date): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}${get("month")}${get("day")}_${get("hour")}${get("minute")}${get("second")}`;
}

function checkRateLimit(ip: string, deviceId: string): boolean {
  const now = Date.now();
  const ipHits = (rateLimitMap.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (ipHits.length >= RATE_LIMIT_MAX) return false;
  
  if (deviceId) {
    const deviceHits = (deviceLimitMap.get(deviceId) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (deviceHits.length >= DEVICE_LIMIT_MAX) return false;
    deviceHits.push(now);
    deviceLimitMap.set(deviceId, deviceHits);
  }

  ipHits.push(now);
  rateLimitMap.set(ip, ipHits);
  return true;
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Kunci idempotensi HANYA dari header (klien mengirim x-idempotency-key); body tidak pernah di-parse di sini.
  const idempotencyKey = (req.headers.get("x-idempotency-key") ?? "").trim();

  if (idempotencyKey) {
    const done = idempotencyMap.get(idempotencyKey);
    if (done) return NextResponse.json({ memory: done.memory });

    const running = inFlightMap.get(idempotencyKey);
    if (running) {
      const r = await running;
      // Duplikat dari request yang sama: sukses dibalas 200 (bukan 201 kedua).
      return NextResponse.json(r.body, { status: r.status === 201 ? 200 : r.status });
    }
  }

  const promise = handleUpload(req, idempotencyKey);
  if (idempotencyKey) {
    inFlightMap.set(idempotencyKey, promise);
    promise.finally(() => inFlightMap.delete(idempotencyKey));
  }
  const result = await promise;
  return NextResponse.json(result.body, { status: result.status });
}

function fail(status: number, error: string): UploadResult {
  return { status, body: { error } };
}

async function handleUpload(req: NextRequest, idempotencyKey: string): Promise<UploadResult> {
  let photoDriveId: string | null = null;
  let audioDriveId: string | null = null;

  try {
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const deviceId = req.headers.get("x-device-id")?.trim() || "";

    // 1) Rate limit SEBELUM body dibaca/di-parse
    if (!checkRateLimit(ip, deviceId)) {
      return fail(429, "Terlalu banyak pengiriman dari jaringan atau perangkat ini.");
    }

    // 2) Tolak body yang jelas terlalu besar tanpa membacanya
    const contentLength = Number(req.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return fail(413, "Ukuran unggahan melebihi batas.");
    }

    // 3) Parse body satu kali; body rusak -> 400, bukan 500
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return fail(400, "Data unggahan tidak valid.");
    }

    const eventSlug = String(form.get("eventSlug") ?? "").trim();
    const guestName = String(form.get("guestName") ?? "").replace(/[\x00-\x1F\x7F-\x9F]/g, "").trim();
    const frameId = String(form.get("frameId") ?? "").trim();
    const photo = form.get("photo");
    const audio = form.get("audio");
    const audioDurationMs = Number(form.get("audioDurationMs") || 0);

    // 4) SELURUH validasi dilakukan sebelum satu pun file di-upload ke Drive
    if (!eventSlug || !/^[a-z0-9-]{1,64}$/.test(eventSlug)) {
      throw new ClientError("Slug acara tidak valid.", 400);
    }
    if (!guestName || guestName.length > 60) {
      throw new ClientError("Nama tamu tidak valid (maks 60 karakter).", 400);
    }
    if (!frameId || !(photo instanceof File)) {
      throw new ClientError("Data unggahan tidak lengkap.", 400);
    }
    try {
      requireFrame(frameId);
    } catch {
      throw new ClientError("Bingkai tidak dikenal.", 400);
    }

    if (photo.size === 0 || photo.size > MAX_PHOTO_BYTES) {
      throw new ClientError("Ukuran foto tidak valid atau melebihi batas.", 413);
    }
    const photoBuffer = Buffer.from(await photo.arrayBuffer());
    if (photoBuffer.length < 3 || photoBuffer[0] !== 0xff || photoBuffer[1] !== 0xd8 || photoBuffer[2] !== 0xff) {
      throw new ClientError("Format foto harus JPEG.", 400);
    }

    let audioBuffer: Buffer | null = null;
    let audioMimeType: string | null = null;
    let audioExt = "";
    if (audio instanceof File && audio.size > 0) {
      if (audio.size > MAX_AUDIO_BYTES) {
        throw new ClientError("Ukuran audio melebihi batas.", 413);
      }
      if (audioDurationMs > MAX_AUDIO_SECONDS * 1000 + 1000) {
        throw new ClientError(`Durasi audio maksimal ${MAX_AUDIO_SECONDS} detik.`, 400);
      }
      const rawMime = (audio.type || "audio/webm").split(";")[0].trim().toLowerCase();
      const ext = AUDIO_EXT_BY_MIME[rawMime];
      if (!ext) {
        throw new ClientError("Format audio tidak didukung.", 400);
      }
      audioBuffer = Buffer.from(await audio.arrayBuffer());
      if (audioBuffer.length === 0 || (ext === "wav" && !isValidWav(audioBuffer))) {
        throw new ClientError("Format audio tidak didukung.", 400);
      }
      audioMimeType = rawMime;
      audioExt = ext;
    }

    const event = await getEventBySlug(eventSlug);
    if (!event) {
      throw new ClientError(`Acara "${eventSlug}" tidak ditemukan atau tidak aktif.`, 404);
    }

    // Kesalahan konfigurasi = masalah server; detail hanya di log
    if (!event.photosFolderId || event.photosFolderId.startsWith("<")) {
      throw new Error(`ID folder foto untuk acara "${eventSlug}" belum dikonfigurasi di events_db.json.`);
    }
    if (audioBuffer && (!event.audiosFolderId || event.audiosFolderId.startsWith("<"))) {
      throw new Error(`ID folder audio untuk acara "${eventSlug}" belum dikonfigurasi di events_db.json.`);
    }

    // 5) Upload (file tidak dipasang publik; akses hanya lewat /api/photo dan /api/audio)
    const now = new Date();
    const randomHex4 = crypto.randomBytes(2).toString("hex");
    const uniqueId = `mem-${now.getTime()}-${randomHex4}`;
    const safeName = sanitizeGuestName(guestName);
    const baseFilename = `${formatTimestamp(now)}_${safeName}_${uniqueId}`;

    photoDriveId = await uploadFileToDrive({
      name: `${baseFilename}.jpg`,
      mimeType: "image/jpeg",
      folderId: event.photosFolderId,
      buffer: photoBuffer,
    });

    if (audioBuffer && audioMimeType) {
      audioDriveId = await uploadFileToDrive({
        name: `${baseFilename}.${audioExt}`,
        mimeType: audioMimeType,
        folderId: event.audiosFolderId,
        buffer: audioBuffer,
      });
    }

    const memory: MemoryRecord = {
      id: uniqueId,
      eventSlug: event.slug,
      guestName,
      frameId,
      photoDriveId,
      audioDriveId,
      audioMimeType,
      isApproved: true,
      createdAt: now.toISOString(),
    };

    await appendMemory(event, memory);
    if (idempotencyKey) idempotencyMap.set(idempotencyKey, { memory, timestamp: Date.now() });

    return { status: 201, body: { memory } };
  } catch (err) {
    console.error("[POST /api/upload]", err);
    // Bersihkan file yatim (foto dan/atau audio) bila database gagal diperbarui
    await Promise.allSettled(
      [photoDriveId, audioDriveId].filter((id): id is string => !!id).map((id) => deleteDriveFile(id))
    );
    const { status, message } = publicError(err);
    return fail(status, message);
  }
}
