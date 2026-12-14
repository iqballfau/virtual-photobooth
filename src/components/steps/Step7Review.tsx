"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Send, Loader2, RefreshCw, AlertCircle } from "lucide-react";
import { compressToLimit, renderComposite } from "@/lib/canvasMerge";
import { requireFrame } from "@/lib/frameConfig";
import { LIMITS, newIdempotencyKey, uploadMemory } from "@/lib/uploadClient";
import type { EventRecord, GuestDraft, MemoryRecord, UploadError } from "@/types/booth";
import { AudioPreview } from "@/components/AudioPreview";

interface Props {
  event: EventRecord;
  draft: GuestDraft;
  onMergedReady: (blob: Blob) => void;
  onBack: () => void;
  onSuccess: (memory: MemoryRecord, mergedBlob: Blob) => void;
}

export function Step7Review({ event, draft, onMergedReady, onBack, onSuccess }: Props) {
  // Idempotency key tetap terjaga untuk percobaan ulang bila gagal
  const idempotencyKeyRef = useRef(newIdempotencyKey());

  // Guard sinkron mencegah double-tap sebelum render ulang
  const isSubmittingRef = useRef(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [mergedBlob, setMergedBlob] = useState<Blob | null>(draft.merged);
  const [rendering, setRendering] = useState(!draft.merged);
  const [renderError, setRenderError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<UploadError | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const previewUrl = useMemo(
    () => (mergedBlob ? URL.createObjectURL(mergedBlob) : null),
    [mergedBlob]
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Bersihkan timer interval saat unmount
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    };
  }, []);

  // Proteksi beforeunload saat sedang mengirim agar tab tidak tertutup tidak sengaja
  useEffect(() => {
    if (!uploading) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [uploading]);

  useEffect(() => {
    if (mergedBlob) return;
    let cancelled = false;

    const run = async () => {
      setRendering(true);
      setRenderError(null);
      try {
        const frame = requireFrame(draft.frameId);
        const raw = await renderComposite(frame, draft.photos, {
          background: event.theme.bgSurface,
        });
        const compressed = await compressToLimit(raw, LIMITS.maxPhotoBytes);
        if (!cancelled) {
          setMergedBlob(compressed);
          onMergedReady(compressed);
        }
      } catch (err) {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : "Gagal menggabungkan foto.");
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [draft.frameId, draft.photos, event.theme.bgSurface, mergedBlob, onMergedReady]);

  const stopProgressTimer = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const getProgressMessage = (sec: number) => {
    if (sec < 3) return "Memproses foto...";
    if (sec < 10) return "Mengunggah kenangan...";
    if (sec <= 25) return "Hampir selesai, mohon tunggu...";
    return "Koneksi sedang lambat, jangan tutup halaman ini...";
  };

  const handleUpload = async () => {
    // Guard sinkron (useRef) + state uploading
    if (!mergedBlob || isSubmittingRef.current || uploading) return;
    isSubmittingRef.current = true;
    setUploading(true);
    setUploadError(null);
    setProgress(0);
    setElapsedSeconds(0);

    stopProgressTimer();
    const startTime = Date.now();
    progressIntervalRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setElapsedSeconds(elapsed);
    }, 1000);

    try {
      const result = await uploadMemory(
        {
          eventSlug: event.slug,
          guestName: draft.guestName,
          frameId: draft.frameId,
          photo: mergedBlob,
          audio: draft.audio
            ? {
                blob: draft.audio.blob,
                extension: draft.audio.extension,
                durationMs: draft.audio.durationMs,
              }
            : null,
          idempotencyKey: idempotencyKeyRef.current,
        },
        (frac) => setProgress(Math.round(frac * 100))
      );

      stopProgressTimer();

      if (result.ok) {
        onSuccess(result.memory, mergedBlob);
      } else {
        isSubmittingRef.current = false;
        setUploading(false);
        setUploadError(result.error);
      }
    } catch {
      stopProgressTimer();
      isSubmittingRef.current = false;
      setUploading(false);
      setUploadError({
        code: "network",
        message: "Terjadi gangguan koneksi. Silakan coba kirim ulang.",
        retryable: true,
      });
    }
  };

  const currentStatusText = getProgressMessage(elapsedSeconds);

  return (
    <div
      className="min-h-dvh w-full flex flex-col px-6 py-6 wedding:!bg-transparent"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={uploading}
          className="inline-flex items-center min-h-[44px] min-w-[44px] -ml-2 px-2.5 text-sm font-medium opacity-80 hover:opacity-100 transition active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 rounded-lg wedding:text-wedding-olive wedding:opacity-100 wedding:focus-visible:ring-wedding-eucalyptus"
          aria-label="Kembali ke langkah audio"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
          Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60 wedding:font-semibold wedding:text-wedding-brown wedding:opacity-100">Langkah 5 / 5 • Pratinjau</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center max-w-xs w-full mx-auto my-4 text-center">
        <p className="text-xs opacity-75 font-medium">Dari: {draft.guestName}</p>

        <div className="relative mt-3 w-full flex items-center justify-center min-h-[300px] rounded-2xl overflow-hidden">
          {rendering && (
            <div className="flex flex-col items-center justify-center gap-2 p-6">
              <Loader2 className="w-6 h-6 animate-spin opacity-60" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-sm opacity-80 animate-pulse">Menyiapkan bingkai fotomu...</p>
            </div>
          )}
          {renderError && <p className="text-sm text-red-700 p-4 wedding:text-wedding-brown">{renderError}</p>}
          {previewUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={previewUrl}
              alt="Hasil Photobooth"
              className="max-h-[420px] w-auto rounded-xl shadow-xl object-contain wedding:ring-1 wedding:ring-wedding-taupe"
            />
          )}

          {/* Overlay pelindung interaksi saat upload berjalan */}
          {uploading && (
            <div
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px] rounded-xl flex flex-col items-center justify-center p-6 text-white z-20 pointer-events-auto wedding:bg-wedding-brown/85 wedding:text-wedding-on-dark"
              aria-live="polite"
            >
              <Loader2 className="w-8 h-8 animate-spin text-white mb-3 wedding:text-wedding-blush" strokeWidth={2} aria-hidden="true" />
              <p className="text-xs font-semibold tracking-wide drop-shadow-md">{currentStatusText}</p>
            </div>
          )}
        </div>

        {draft.audio && (
          <div className={`mt-4 w-full ${uploading ? "pointer-events-none opacity-60" : ""}`}>
            <AudioPreview blob={draft.audio.blob} durationMs={draft.audio.durationMs} />
          </div>
        )}

        {uploadError && (
          <div className="mt-4 w-full text-xs text-red-800 bg-red-100 p-3 rounded-xl flex items-start text-left gap-2 border border-red-200 wedding:text-wedding-brown wedding:bg-wedding-blush/60 wedding:border-wedding-dusty">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5 wedding:text-wedding-brown" strokeWidth={1.75} aria-hidden="true" />
            <div className="flex-1">
              <p className="font-semibold">Pengiriman belum berhasil</p>
              <p className="mt-0.5 opacity-90">{uploadError.message}</p>
            </div>
          </div>
        )}

        <div className="mt-5 w-full flex flex-col gap-2.5">
          <button
            type="button"
            disabled={!mergedBlob || rendering || uploading}
            onClick={() => void handleUpload()}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md transition active:scale-[0.98] duration-150 disabled:opacity-50 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:border wedding:border-wedding-sage/70 wedding:hover:!bg-wedding-olive-hover wedding:active:!bg-wedding-olive-hover wedding:focus-visible:ring-wedding-eucalyptus wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-ivory wedding:disabled:!bg-wedding-taupe wedding:disabled:!text-wedding-brown wedding:disabled:!border-wedding-taupe wedding:disabled:!opacity-100"
            style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
            aria-live="polite"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                <span>{currentStatusText}</span>
              </>
            ) : uploadError ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
                <span>Coba Kirim Ulang</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
                <span>Bagikan Momen</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
