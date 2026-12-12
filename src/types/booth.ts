// Tipe data bersama (client & server). Sumber: Master Specification bagian 3 & 5.

/* ------------------------------ Frame ------------------------------ */

/** Area foto di kanvas bingkai (piksel, 0,0 = kiri atas; sama dengan nilai di Figma). */
export interface FrameSlot {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FrameConfig {
  id: string;
  name: string;
  /** PNG overlay (bagian slot transparan), di /public/frames */
  overlayUrl: string;
  canvasWidth: number;
  canvasHeight: number;
  slots: FrameSlot[];
}

/* ------------------------------ Event ------------------------------ */

export interface EventTheme {
  bgPrimary: string;
  bgSurface: string;
  accent: string;
  textOnDark: string;
  textOnLight: string;
}

export interface EventRecord {
  id: string;
  slug: string;
  title: string;
  eventDate: string;
  quote: string;
  theme: EventTheme;
  coverImageUrl: string;
  driveFolderId: string;
  photosFolderId: string;
  audiosFolderId: string;
  memoriesJsonFileId: string;
  isActive: boolean;

  /* --- Opsional (acara lama tetap valid tanpa field ini) --- */
  /** Id preset tema visual, mis. "stationery-gold". Tidak ada = fallback per slug. */
  themePreset?: string;
  /** Nama panggilan pasangan, mis. "Iqbal & Aprilivia". Fallback: `title`. */
  coupleShortName?: string;
  /** Nama lengkap pasangan. */
  coupleFullNames?: string;
  /** Label jenis acara, mis. "PERNIKAHAN INTIMATE". */
  eventLabel?: string;
  /** Lokasi singkat, mis. "GARUT". */
  location?: string;
  /** Jadwal, mis. "Akad Nikah: 08.00 - 10.00 WIB". */
  schedule?: string;
  /** Sambutan singkat untuk tamu di layar cover. */
  welcomeMessage?: string;
}

/* ----------------------------- Memories ----------------------------- */

export interface MemoryRecord {
  id: string;
  eventSlug: string;
  guestName: string;
  frameId: string;
  photoDriveId: string;
  audioDriveId: string | null;
  audioMimeType: string | null;
  /** default true (tampil langsung); admin dapat menyembunyikan */
  isApproved: boolean;
  createdAt: string; // ISO 8601 UTC
}

/** Bentuk yang dikirim API galeri ke tamu (tanpa ID internal yang tak perlu). */
export interface GalleryResponse {
  items: MemoryRecord[];
  page: number;
  limit: number;
  hasMore: boolean;
}

/* --------------------------- Sesi tamu (client) --------------------------- */

export type FacingMode = "user" | "environment";

export interface CapturedPhoto {
  /** JPEG, sudah di-crop ke rasio slot dan (bila kamera depan) sudah di-mirror */
  blob: Blob;
  width: number;
  height: number;
  mirrored: boolean;
  capturedAt: number;
}

export interface RecordedAudio {
  blob: Blob;
  /** MIME dasar tanpa parameter codec, mis. "audio/wav" atau "audio/webm" */
  mimeType: string;
  /** "wav" | "webm" | "mp4" | "m4a" | "aac" */
  extension: string;
  durationMs: number;
  /** True jika rekaman berhasil dinormalisasi menjadi WAV */
  normalized?: boolean;
}

/**
 * Seluruh data sesi tamu. Disimpan di state memori (useRef/useState) selama
 * layar Review & Upload sehingga gagal upload TIDAK menghapus foto/audio.
 */
export interface GuestDraft {
  eventSlug: string;
  guestName: string;
  frameId: string;
  photos: CapturedPhoto[];
  audio: RecordedAudio | null;
  /** Hasil gabungan foto + frame (JPEG), dihitung ulang bila perlu */
  merged: Blob | null;
}

/* ------------------------------ Error ------------------------------ */

export type MediaErrorCode =
  | "permission_denied"
  | "not_found"
  | "in_use"
  | "insecure_context"
  | "unsupported"
  | "unknown";

export interface MediaErrorInfo {
  code: MediaErrorCode;
  message: string;
}

export type UploadErrorCode =
  | "network"
  | "timeout"
  | "too_large"
  | "rate_limited"
  | "server"
  | "invalid";

export interface UploadError {
  code: UploadErrorCode;
  message: string;
  retryable: boolean;
}

export type UploadResult =
  | { ok: true; memory: MemoryRecord }
  | { ok: false; error: UploadError };
