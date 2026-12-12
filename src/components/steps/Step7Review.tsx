"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  const idempotencyKeyRef = useRef(newIdempotencyKey());

  const [mergedBlob, setMergedBlob] = useState<Blob | null>(draft.merged);
  const [rendering, setRendering] = useState(!draft.merged);
  const [renderError, setRenderError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<UploadError | null>(null);

  const previewUrl = useMemo(
    () => (mergedBlob ? URL.createObjectURL(mergedBlob) : null),
    [mergedBlob]
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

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

  const handleUpload = async () => {
    if (!mergedBlob || uploading) return;
    setUploading(true);
    setUploadError(null);
    setProgress(0);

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

    setUploading(false);

    if (result.ok) {
      onSuccess(result.memory, mergedBlob);
    } else {
      setUploadError(result.error);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col px-6 py-8"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={uploading}
          className="text-sm font-medium opacity-80 disabled:opacity-40"
        >
          ← Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60">Preview</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center max-w-xs w-full mx-auto my-4 text-center">
        <p className="text-xs opacity-75">Dari: {draft.guestName}</p>

        <div className="mt-3 w-full flex items-center justify-center min-h-[300px]">
          {rendering && <p className="text-sm animate-pulse">Menyiapkan bingkai fotomu...</p>}
          {renderError && <p className="text-sm text-red-700">{renderError}</p>}
          {previewUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={previewUrl}
              alt="Hasil Photobooth"
              className="max-h-[420px] w-auto rounded-xl shadow-xl"
            />
          )}
        </div>

        {draft.audio && (
          <div className="mt-4 w-full">
            <AudioPreview blob={draft.audio.blob} durationMs={draft.audio.durationMs} />
          </div>
        )}

        {uploadError && (
          <div className="mt-4 w-full text-xs text-red-800 bg-red-100 p-3 rounded-xl">
            {uploadError.message}
          </div>
        )}

        <div className="mt-5 w-full flex flex-col gap-2.5">
          <button
            type="button"
            disabled={!mergedBlob || rendering || uploading}
            onClick={() => void handleUpload()}
            className="w-full py-3.5 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md disabled:opacity-50"
            style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
          >
            {uploading
              ? `Mengirim... ${progress}%`
              : uploadError
                ? "Coba Kirim Ulang"
                : "Bagikan Momen"}
          </button>
        </div>
      </div>
    </div>
  );
}