"use client";

import { useEffect, useMemo, useState } from "react";
import { cooldownRemainingSeconds } from "@/lib/uploadClient";
import type { EventRecord, MemoryRecord } from "@/types/booth";
import { SafeImage } from "@/components/SafeImage";

interface Props {
  event: EventRecord;
  memory: MemoryRecord;
  mergedBlob: Blob | null;
  onOpenGallery: () => void;
  onBackHome: () => void;
}

function formatSec(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function Step8Success({ event, memory, mergedBlob, onOpenGallery, onBackHome }: Props) {
  const [cooldown, setCooldown] = useState(() => cooldownRemainingSeconds());

  const localUrl = useMemo(
    () => (mergedBlob ? URL.createObjectURL(mergedBlob) : null),
    [mergedBlob]
  );

  useEffect(() => {
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [localUrl]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown(cooldownRemainingSeconds()), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const previewSrc = localUrl ?? `/api/photo/${memory.photoDriveId}?w=800&e=${encodeURIComponent(event.slug)}`;
  const downloadSrc = localUrl ?? `/api/photo/${memory.photoDriveId}?e=${encodeURIComponent(event.slug)}`;

  const handleDownload = async () => {
    try {
      if (localUrl && navigator.share && navigator.canShare) {
        const res = await fetch(localUrl);
        const blob = await res.blob();
        const file = new File([blob], `photobooth-${event.slug}-${memory.id}.jpg`, { type: blob.type });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Photobooth",
          });
          return;
        }
      }
    } catch {
      // Fallback
    }

    const a = document.createElement("a");
    a.href = downloadSrc;
    a.download = `photobooth-${event.slug}-${memory.id}.jpg`;
    a.click();
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-8 text-center"
      style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
    >
      {cooldown > 0 && (
        <span className="px-3 py-1 rounded-full text-xs bg-white/15 mb-4">
          Cooldown foto berikutnya: {formatSec(cooldown)}
        </span>
      )}

      <h2 className="text-2xl font-serif font-bold">Terima Kasih, {memory.guestName}!</h2>
      <p className="mt-1 text-xs opacity-80">Kenanganmu sudah tersimpan di galeri acara.</p>

      <div className="my-5">
        <SafeImage
          src={previewSrc}
          alt={memory.guestName}
          className="max-h-[380px] w-auto rounded-xl shadow-2xl mx-auto"
          errorClassName="h-48 w-full max-w-xs rounded-xl mx-auto"
        />
        <p className="mt-2 text-[10px] opacity-60">Tekan lama foto untuk menyimpan ke Galeri</p>
      </div>

      <div className="w-full max-w-xs flex flex-col gap-3">
        <button
          type="button"
          onClick={handleDownload}
          className="w-full py-3.5 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md"
          style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
        >
          Unduh Softfile
        </button>

        <button
          type="button"
          onClick={onOpenGallery}
          className="w-full py-3 rounded-full font-medium text-sm tracking-wider uppercase border"
          style={{ borderColor: event.theme.textOnDark, color: event.theme.textOnDark }}
        >
          Jelajahi Kenangan
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="mt-1 text-xs opacity-75 underline"
        >
          Kembali ke Halaman Utama
        </button>
      </div>
    </div>
  );
}