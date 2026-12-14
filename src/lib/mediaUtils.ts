import type { FacingMode, MediaErrorInfo, RecordedAudio } from "@/types/booth";

/* =====================================================================
 * mediaUtils.ts — kamera & mikrofon lintas browser (hanya di browser).
 * ===================================================================== */

/* ------------------------------- Error ------------------------------- */

export class MediaAccessError extends Error {
  info: MediaErrorInfo;
  constructor(info: MediaErrorInfo) {
    super(info.message);
    this.info = info;
  }
}

export function mapMediaError(err: unknown, device: "kamera" | "mikrofon"): MediaErrorInfo {
  const name = (err as { name?: string })?.name;
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
    case "PermissionDeniedError":
      return {
        code: "permission_denied",
        message: `Izin ${device} ditolak. Ketuk ikon gembok/pengaturan di address bar, izinkan ${device}, lalu coba lagi.`,
      };
    case "NotFoundError":
    case "OverconstrainedError":
    case "DevicesNotFoundError":
      return { code: "not_found", message: `${device[0].toUpperCase()}${device.slice(1)} tidak ditemukan di perangkat ini.` };
    case "NotReadableError":
    case "AbortError":
    case "TrackStartError":
      return {
        code: "in_use",
        message: `${device[0].toUpperCase()}${device.slice(1)} sedang dipakai aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.`,
      };
    default:
      return { code: "unknown", message: `Tidak dapat mengakses ${device}. Silakan coba lagi.` };
  }
}

function assertSecureMediaSupport(device: "kamera" | "mikrofon") {
  if (typeof window === "undefined") throw new MediaAccessError({ code: "unsupported", message: "Hanya tersedia di browser." });
  if (!window.isSecureContext) {
    throw new MediaAccessError({
      code: "insecure_context",
      message: `Akses ${device} membutuhkan HTTPS. Buka lewat https://aprilivia.iqbalfauzan.my.id/photobooth.`,
    });
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new MediaAccessError({ code: "unsupported", message: `Browser ini tidak mendukung akses ${device}. Coba Chrome atau Safari terbaru.` });
  }
}

/* ------------------------------- Kamera ------------------------------- */

/** Kamera depan ("user") ditampilkan mirror, kamera belakang tidak. */
export const shouldMirror = (facing: FacingMode) => facing === "user";

export async function openCamera(facing: FacingMode = "user"): Promise<MediaStream> {
  assertSecureMediaSupport("kamera");
  const attempts: MediaStreamConstraints[] = [
    {
      video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    },
    { video: { facingMode: facing }, audio: false },
    { video: true, audio: false }, // fallback terakhir (mis. desktop tanpa facingMode)
  ];

  let lastErr: unknown;
  for (const constraints of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (e) {
      lastErr = e;
      const n = (e as { name?: string })?.name;
      // Izin ditolak / device dipakai → tak ada gunanya coba constraint lain
      if (n === "NotAllowedError" || n === "SecurityError" || n === "NotReadableError") break;
    }
  }
  throw new MediaAccessError(mapMediaError(lastErr, "kamera"));
}

export function stopStream(stream: MediaStream | null | undefined) {
  stream?.getTracks().forEach((t) => t.stop());
}

/**
 * Pasang stream ke <video>. playsInline + muted wajib agar iOS Safari
 * memutar inline & mengizinkan autoplay.
 */
export async function attachStream(video: HTMLVideoElement, stream: MediaStream) {
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play();
  if (video.videoWidth === 0) {
    await new Promise<void>((resolve) => {
      video.addEventListener("loadedmetadata", () => resolve(), { once: true });
    });
  }
}

/* -------------------------------- Audio -------------------------------- */

interface AudioFormat {
  /** string lengkap utk MediaRecorder, mis. "audio/webm;codecs=opus" */
  recorderType: string;
  /** MIME dasar utk disimpan/dikirim, mis. "audio/webm" */
  mimeType: string;
  extension: "webm" | "m4a" | "aac";
}

const AUDIO_CANDIDATES: AudioFormat[] = [
  { recorderType: "audio/webm;codecs=opus", mimeType: "audio/webm", extension: "webm" }, // Chrome/Firefox/Android
  { recorderType: "audio/webm", mimeType: "audio/webm", extension: "webm" },
  { recorderType: "audio/mp4", mimeType: "audio/mp4", extension: "m4a" }, // iOS Safari
  { recorderType: "audio/aac", mimeType: "audio/aac", extension: "aac" },
];

export function pickAudioFormat(): AudioFormat | null {
  if (typeof MediaRecorder === "undefined") return null;
  return AUDIO_CANDIDATES.find((c) => MediaRecorder.isTypeSupported(c.recorderType)) ?? null;
}

export function isAudioRecordingSupported(): boolean {
  return typeof window !== "undefined" && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia && pickAudioFormat() !== null;
}

/** Normalisasi MIME dari blob (mis. "audio/webm;codecs=opus" → "audio/webm"). */
export function baseMime(mime: string): string {
  return mime.split(";")[0].trim().toLowerCase();
}

export function extensionForMime(mime: string): string {
  switch (baseMime(mime)) {
    case "audio/webm":
      return "webm";
    case "audio/mp4":
    case "audio/x-m4a":
      return "m4a";
    case "audio/aac":
      return "aac";
    default:
      return "webm";
  }
}

export interface AudioRecorderHandle {
  /** Berhenti & kembalikan hasil rekaman */
  stop: () => Promise<RecordedAudio>;
  /** Batalkan tanpa hasil */
  cancel: () => void;
}

export interface StartRecordingOptions {
  maxSeconds: number;
  onTick?: (elapsedMs: number) => void;
  /** Dipanggil saat batas durasi tercapai & rekaman berhenti otomatis */
  onAutoStop?: (audio: RecordedAudio) => void;
}

export async function startAudioRecording(opts: StartRecordingOptions): Promise<AudioRecorderHandle> {
  assertSecureMediaSupport("mikrofon");
  const format = pickAudioFormat();
  if (!format) {
    throw new MediaAccessError({ code: "unsupported", message: "Browser ini tidak mendukung rekaman suara. Kamu tetap bisa mengirim tanpa suara." });
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    throw new MediaAccessError(mapMediaError(e, "mikrofon"));
  }

  const recorder = new MediaRecorder(stream, { mimeType: format.recorderType });
  const chunks: Blob[] = [];
  const startedAt = Date.now();
  let settled = false;
  let tickTimer: ReturnType<typeof setInterval> | undefined;
  let limitTimer: ReturnType<typeof setTimeout> | undefined;
  let resolveStop: ((a: RecordedAudio) => void) | undefined;
  let rejectStop: ((e: Error) => void) | undefined;

  const cleanup = () => {
    clearInterval(tickTimer);
    clearTimeout(limitTimer);
    stopStream(stream);
  };

  const buildResult = async (): Promise<RecordedAudio> => {
    const actual = recorder.mimeType || format.recorderType;
    const rawBlob = new Blob(chunks, { type: actual });
    
    const { blob, durationMs, normalized } = await normalizeToWav(rawBlob, opts.maxSeconds);
    
    if (normalized) {
      return {
        blob,
        mimeType: "audio/wav",
        extension: "wav",
        durationMs,
        normalized: true,
      };
    } else {
      const mimeType = baseMime(actual);
      return {
        blob: rawBlob,
        mimeType,
        extension: extensionForMime(mimeType),
        durationMs: Math.min(Date.now() - startedAt, opts.maxSeconds * 1000),
        normalized: false,
      };
    }
  };

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  recorder.onerror = () => {
    cleanup();
    if (!settled) {
      settled = true;
      rejectStop?.(new Error("Rekaman suara gagal. Silakan ulangi."));
    }
  };
  recorder.onstop = async () => {
    cleanup();
    if (settled) return;
    settled = true;
    if (chunks.length === 0) {
      rejectStop?.(new Error("Rekaman kosong. Silakan ulangi."));
      return;
    }
    try {
      const result = await buildResult();
      if (resolveStop) resolveStop(result);
      else opts.onAutoStop?.(result);
    } catch (err) {
      rejectStop?.(new Error("Gagal memproses rekaman suara."));
    }
  };

  // Rekam sekaligus tanpa timeslice agar MP4 tidak terfragmentasi di iOS Safari
  recorder.start();
  tickTimer = setInterval(() => opts.onTick?.(Date.now() - startedAt), 200);
  limitTimer = setTimeout(() => {
    if (recorder.state !== "inactive") recorder.stop();
  }, opts.maxSeconds * 1000);

  return {
    stop: () =>
      new Promise<RecordedAudio>((resolve, reject) => {
        resolveStop = resolve;
        rejectStop = reject;
        if (recorder.state === "inactive") {
          reject(new Error("Rekaman sudah berhenti."));
          return;
        }
        recorder.stop();
      }),
    cancel: () => {
      settled = true;
      if (recorder.state !== "inactive") recorder.stop();
      cleanup();
    },
  };
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

export async function normalizeToWav(
  blob: Blob,
  maxSeconds: number,
  opts?: { sampleRate?: number }
): Promise<{ blob: Blob; durationMs: number; normalized: boolean }> {
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    const ctx = new AudioContextClass();
    
    // Safely decode audio data
    const audioBuffer = await new Promise<AudioBuffer>((resolve, reject) => {
      ctx.decodeAudioData(arrayBuffer, resolve, reject);
    });
    
    const targetSampleRate = opts?.sampleRate || 16000;
    const targetDuration = Math.min(audioBuffer.duration, maxSeconds);
    const targetLength = Math.floor(targetDuration * targetSampleRate);
    
    const offlineCtx = new OfflineAudioContext(1, targetLength, targetSampleRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineCtx.destination);
    source.start(0);
    
    const renderedBuffer = await offlineCtx.startRendering();
    
    // Convert to 16-bit PCM WAV
    const channelData = renderedBuffer.getChannelData(0);
    const buffer = new ArrayBuffer(44 + channelData.length * 2);
    const view = new DataView(buffer);
    
    // RIFF chunk descriptor
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + channelData.length * 2, true); // little-endian
    writeString(view, 8, 'WAVE');
    
    // FMT sub-chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, targetSampleRate, true);
    view.setUint32(28, targetSampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    
    // Data sub-chunk
    writeString(view, 36, 'data');
    view.setUint32(40, channelData.length * 2, true);
    
    let offset = 44;
    for (let i = 0; i < channelData.length; i++, offset += 2) {
      let s = Math.max(-1, Math.min(1, channelData[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    
    ctx.close().catch(() => {});
    
    return {
      blob: new Blob([view], { type: "audio/wav" }),
      durationMs: targetDuration * 1000,
      normalized: true
    };
  } catch (err) {
    console.warn("[normalizeToWav] Audio normalization failed, falling back to original blob:", err);
    return {
      blob,
      durationMs: maxSeconds * 1000, // Fallback guess
      normalized: false
    };
  }
}
