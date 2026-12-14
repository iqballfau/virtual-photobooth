"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, Download, Images, ArrowLeft } from "lucide-react";
import { cooldownRemainingSeconds } from "@/lib/uploadClient";
import type { EventRecord, MemoryRecord } from "@/types/booth";
import { SafeImage } from "@/components/SafeImage";
import { getEventDisplay } from "@/lib/eventInfo";
import { withBasePath } from "@/lib/basePath";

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
  const display = getEventDisplay(event);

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

  const previewSrc = localUrl ?? withBasePath(`/api/photo/${memory.photoDriveId}?w=800&e=${encodeURIComponent(event.slug)}`);
  const downloadSrc = localUrl ?? withBasePath(`/api/photo/${memory.photoDriveId}?e=${encodeURIComponent(event.slug)}`);

  const handleDownload = async () => {
    try {
      if (localUrl && navigator.share && navigator.canShare) {
        const res = await fetch(localUrl);
        const blob = await res.blob();
        const file = new File([blob], `photobooth-${event.slug}-${memory.id}.jpg`, { type: blob.type });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Photobooth ${display.coupleName}`,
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
      className="min-h-dvh w-full flex flex-col items-center justify-center px-6 py-8 text-center wedding:!bg-transparent wedding:!text-wedding-text"
      style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
    >
      {cooldown > 0 && (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-white/15 mb-3 wedding:bg-wedding-accent wedding:border wedding:border-wedding-border/60">
          <Clock className="w-3.5 h-3.5 mr-1.5 opacity-80" strokeWidth={1.75} aria-hidden="true" />
          Cooldown foto berikutnya: {formatSec(cooldown)}
        </span>
      )}

      <CheckCircle2 className="w-12 h-12 text-white/90 mb-3 wedding:text-wedding-earth" strokeWidth={1.5} aria-hidden="true" />
      <h2 className="text-2xl font-serif font-bold">Terima Kasih, {memory.guestName}!</h2>
      <p className="mt-2 max-w-xs text-sm opacity-85 leading-relaxed">
        {display.personalized
          ? `Foto dan doamu sudah sampai untuk ${display.coupleName}. Meski tak bisa hadir langsung, kehangatanmu ikut menemani hari bahagia kami.`
          : "Kenanganmu sudah tersimpan di galeri acara."}
      </p>

      <div className="my-5">
        <SafeImage
          src={previewSrc}
          alt={memory.guestName}
          className="max-h-[380px] w-auto rounded-xl shadow-2xl mx-auto wedding:ring-1 wedding:ring-wedding-border/60"
          errorClassName="h-48 w-full max-w-xs rounded-xl mx-auto"
        />
        <p className="mt-2 text-[10px] opacity-60 wedding:opacity-80">Tekan lama foto untuk menyimpan ke Galeri</p>
      </div>

      <div className="w-full max-w-xs flex flex-col gap-3">
        <button
          type="button"
          onClick={handleDownload}
          className="w-full min-h-[48px] py-3.5 px-4 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md transition active:scale-[0.98] duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 wedding:!bg-wedding-primary-strong wedding:!text-wedding-on-primary wedding:border wedding:border-wedding-accent/70 wedding:hover:!bg-wedding-primary-hover wedding:active:!bg-wedding-primary-hover wedding:focus-visible:ring-wedding-primary-strong wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-bg"
          style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
        >
          <Download className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
          Unduh Softfile
        </button>

        <button
          type="button"
          onClick={onOpenGallery}
          className="w-full min-h-[44px] py-3 px-4 rounded-full font-medium text-sm tracking-wider uppercase border transition active:scale-[0.98] duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 wedding:!border-wedding-primary/70 wedding:!text-wedding-primary-ink wedding:hover:bg-wedding-primary/10 wedding:focus-visible:ring-wedding-primary-strong"
          style={{ borderColor: event.theme.textOnDark, color: event.theme.textOnDark }}
        >
          <Images className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
          {display.personalized ? "Lihat Doa & Kenangan" : "Jelajahi Kenangan"}
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="mt-1 min-h-[44px] inline-flex items-center justify-center text-xs opacity-75 hover:opacity-100 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 rounded wedding:text-wedding-primary-ink wedding:opacity-100 wedding:focus-visible:ring-wedding-primary-strong"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} aria-hidden="true" />
          Kembali ke Halaman Utama
        </button>
      </div>
    </div>
  );
}
