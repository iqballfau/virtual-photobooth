import type { MemoryRecord, UploadError, UploadResult } from "@/types/booth";
import { withBasePath } from "./basePath";

/* =====================================================================
 * uploadClient.ts — kirim foto+audio ke POST /api/upload.
 * Tidak pernah menghapus draft; pemanggil memutuskan reset hanya jika ok.
 * Endpoint server dibuat di Fase 2; kontrak form-data di bawah ini.
 *
 * multipart/form-data:
 *   eventSlug, guestName, frameId   (string)
 *   photo                           (File image/jpeg)
 *   audio?                          (File audio/*), audioDurationMs?
 *   idempotencyKey                  (string) — sama untuk setiap retry
 * ===================================================================== */

export const LIMITS = {
  maxPhotoBytes: Number(process.env.NEXT_PUBLIC_MAX_PHOTO_BYTES ?? 2_097_152),
  maxAudioSeconds: Number(process.env.NEXT_PUBLIC_MAX_AUDIO_SECONDS ?? 30),
  cooldownSeconds: Number(process.env.NEXT_PUBLIC_UPLOAD_COOLDOWN_SECONDS ?? 180),
} as const;

const UPLOAD_TIMEOUT_MS = 60_000;

export interface UploadPayload {
  eventSlug: string;
  guestName: string;
  frameId: string;
  photo: Blob;
  audio?: { blob: Blob; extension: string; durationMs: number } | null;
  /** Dibuat sekali per sesi review; server memakainya agar retry tidak membuat duplikat. */
  idempotencyKey: string;
}

export function newIdempotencyKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Nama tamu → aman untuk nama file Drive (maks 24 karakter), mis. "Iqbal Fauzan" → "Iqbal-Fauzan". */
export function sanitizeGuestName(name: string, max = 24): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, max)
    .replace(/^-|-$/g, "");
  return cleaned || "Tamu";
}

function fail(code: UploadError["code"], message: string, retryable: boolean): UploadResult {
  return { ok: false, error: { code, message, retryable } };
}

/* ------------------------------ Device ID ------------------------------ */

const DEVICE_ID_KEY = "photobooth:deviceId";

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = newIdempotencyKey();
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

export function uploadMemory(
  payload: UploadPayload,
  onProgress?: (fraction: number) => void
): Promise<UploadResult> {
  // Validasi lokal dulu agar tamu tidak menunggu hanya untuk ditolak server
  if (payload.photo.size > LIMITS.maxPhotoBytes) {
    return Promise.resolve(fail("too_large", "Ukuran foto melebihi batas. Ambil ulang foto.", false));
  }
  if (payload.audio && payload.audio.durationMs > LIMITS.maxAudioSeconds * 1000 + 500) {
    return Promise.resolve(fail("too_large", `Rekaman suara maksimal ${LIMITS.maxAudioSeconds} detik.`, false));
  }

  const form = new FormData();
  form.append("eventSlug", payload.eventSlug);
  form.append("guestName", payload.guestName);
  form.append("frameId", payload.frameId);
  form.append("idempotencyKey", payload.idempotencyKey);
  form.append("photo", payload.photo, "photo.jpg");
  if (payload.audio) {
    form.append("audio", payload.audio.blob, `audio.${payload.audio.extension}`);
    form.append("audioDurationMs", String(Math.round(payload.audio.durationMs)));
  }

  return new Promise<UploadResult>((resolve) => {
    // XHR dipakai (bukan fetch) agar ada progress upload & timeout yang jelas
    const xhr = new XMLHttpRequest();
    xhr.open("POST", withBasePath("/api/upload"));
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.responseType = "json";
    
    const deviceId = getDeviceId();
    if (deviceId) {
      xhr.setRequestHeader("x-device-id", deviceId);
    }
    // Server membaca kunci idempotensi dari header ini (body tidak di-parse lebih awal)
    xhr.setRequestHeader("x-idempotency-key", payload.idempotencyKey);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onerror = () =>
      resolve(fail("network", "Koneksi terputus. Foto dan suaramu masih aman — tekan “Coba Kirim Ulang”.", true));
    xhr.ontimeout = () =>
      resolve(fail("timeout", "Pengiriman terlalu lama. Foto dan suaramu masih aman — tekan “Coba Kirim Ulang”.", true));
    xhr.onload = () => {
      let body = xhr.response as { memory?: MemoryRecord; error?: string } | null;
      if (typeof xhr.response === "string") {
        try {
          body = JSON.parse(xhr.response);
        } catch {
          // abaikan
        }
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.memory) {
        onProgress?.(1);
        resolve({ ok: true, memory: body.memory });
        return;
      }
      const serverMsg = body?.error;
      if (xhr.status === 429) {
        resolve(fail("rate_limited", serverMsg ?? "Terlalu banyak pengiriman. Tunggu beberapa menit lalu coba lagi.", true));
      } else if (xhr.status === 413) {
        resolve(fail("too_large", serverMsg ?? "File terlalu besar untuk dikirim.", false));
      } else if (xhr.status >= 400 && xhr.status < 500) {
        resolve(fail("invalid", serverMsg ?? "Data tidak valid. Periksa nama dan coba lagi.", false));
      } else {
        // 5xx: jangan tampilkan pesan server apa pun; pakai pesan generik klien
        resolve(fail("server", "Server sedang bermasalah. Foto dan suaramu masih aman di perangkatmu — coba kirim ulang.", true));
      }
    };
    xhr.send(form);
  });
}

/* ------------------------------ Cooldown ------------------------------ */

const COOLDOWN_KEY = "photobooth:lastUploadAt";

/** localStorage bisa melempar (mode privat/diblokir) — jangan pernah memblokir alur. */
export function markUploadDone(now = Date.now()) {
  try {
    localStorage.setItem(COOLDOWN_KEY, String(now));
  } catch {
    /* abaikan */
  }
}

/** Sisa detik cooldown (0 = boleh unggah lagi). */
export function cooldownRemainingSeconds(now = Date.now()): number {
  try {
    const last = Number(localStorage.getItem(COOLDOWN_KEY) ?? 0);
    if (!last) return 0;
    return Math.max(0, Math.ceil((last + LIMITS.cooldownSeconds * 1000 - now) / 1000));
  } catch {
    return 0;
  }
}
