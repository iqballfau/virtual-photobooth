"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Download, Plus, Loader2 } from "lucide-react";
import type { EventRecord, MemoryRecord } from "@/types/booth";
import { AudioPreview } from "@/components/AudioPreview";
import { SafeImage } from "@/components/SafeImage";
import { resolveThemePreset } from "@/lib/themePresets";
import { StationeryCard } from "@/components/ui/WeddingOrnaments";
import { withBasePath } from "@/lib/basePath";

interface Props {
  event: EventRecord;
  memory: MemoryRecord;
  onClose: () => void;
  onAddMoment: () => void;
}

/**
 * Gambar viewer bertahap: thumbnail grid (w=400, biasanya sudah ada di cache browser) tampil
 * lebih dulu dengan spinner di tengah, lalu diganti gambar w=1600 begitu selesai dimuat.
 * Bila gambar penuh gagal, jatuh ke SafeImage (placeholder + tombol "Coba lagi").
 */
function ViewerImage({ thumbSrc, fullSrc, alt, className, errorClassName }: {
  thumbSrc: string;
  fullSrc: string;
  alt: string;
  className: string;
  errorClassName: string;
}) {
  const [fullLoaded, setFullLoaded] = useState(false);
  const [thumbLoaded, setThumbLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <SafeImage src={fullSrc} alt={alt} className={className} errorClassName={errorClassName} />;
  }

  return (
    <div className="relative overflow-hidden" aria-busy={!fullLoaded}>
      {!fullLoaded && !thumbLoaded && (
        // Sebelum thumbnail siap: kotak shimmer agar area viewer tidak kosong.
        <div
          aria-hidden="true"
          className="h-64 w-full max-w-xs mx-auto rounded-xl bg-neutral-200/60 animate-pulse motion-reduce:animate-none wedding:rounded-md wedding:bg-wedding-bg"
        />
      )}
      {!fullLoaded && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbSrc}
          alt=""
          aria-hidden="true"
          decoding="async"
          referrerPolicy="no-referrer"
          className={`${className} ${thumbLoaded ? "" : "hidden"} blur-[2px] motion-reduce:blur-none`}
          onLoad={() => setThumbLoaded(true)}
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={fullSrc}
        alt={alt}
        decoding="async"
        referrerPolicy="no-referrer"
        className={
          fullLoaded
            ? `${className} animate-fade-in motion-reduce:animate-none`
            : "absolute inset-0 h-full w-full opacity-0 pointer-events-none"
        }
        onLoad={() => setFullLoaded(true)}
        onError={() => setFailed(true)}
      />
      {!fullLoaded && (
        <div role="status" className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-2 text-xs font-medium text-black/70 shadow-sm wedding:bg-wedding-surface/90 wedding:text-wedding-primary-ink">
            <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" strokeWidth={1.75} aria-hidden="true" />
            Memuat foto…
          </span>
        </div>
      )}
    </div>
  );
}

export function MemoryDetailModal({ event, memory, onClose, onAddMoment }: Props) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const thumbImg = withBasePath(`/api/photo/${memory.photoDriveId}?w=400&e=${encodeURIComponent(event.slug)}`);
  const fullImg = withBasePath(`/api/photo/${memory.photoDriveId}?w=1600&e=${encodeURIComponent(event.slug)}`);
  const originalImg = withBasePath(`/api/photo/${memory.photoDriveId}?e=${encodeURIComponent(event.slug)}`);

  // 1. Kunci scroll body saat modal terbuka, dan pulihkan saat unmount
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // 2. Fokus awal ke tombol tutup & tutup dengan tombol Escape
  useEffect(() => {
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const themed = resolveThemePreset(event) === "stationery-gold";
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  const content = (
    <>
        <div className="flex items-center justify-between mb-3">
          <div className="text-left">
            <p id="modal-guest-name" className="font-semibold text-sm">
              {memory.guestName}
            </p>
            <p className="text-[11px] opacity-60">
              {new Date(memory.createdAt).toLocaleString("id-ID")}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 -mt-2 rounded-full flex items-center justify-center bg-black/5 hover:bg-black/10 active:scale-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:bg-wedding-bg wedding:text-wedding-primary-ink wedding:focus-visible:ring-wedding-primary-strong"
            aria-label="Tutup detail kenangan"
          >
            <X className="w-4 h-4 opacity-80" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <ViewerImage
          key={memory.id}
          thumbSrc={thumbImg}
          fullSrc={fullImg}
          alt={memory.guestName}
          className="max-h-[55vh] w-auto mx-auto rounded-xl shadow wedding:rounded-md wedding:ring-1 wedding:ring-wedding-border/60"
          errorClassName="h-48 w-full max-w-xs mx-auto rounded-xl"
        />

        {memory.audioDriveId && (
          <div className="mt-4">
            <AudioPreview src={withBasePath(`/api/audio/${memory.audioDriveId}?e=${encodeURIComponent(event.slug)}`)} />
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <a
            href={originalImg}
            download={`photobooth-${event.slug}-${memory.id}.jpg`}
            className="flex-1 min-h-[44px] py-2.5 px-3 bg-black/10 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-black/15 transition active:scale-95 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:bg-transparent wedding:border wedding:border-wedding-primary/70 wedding:text-wedding-primary-ink wedding:hover:bg-wedding-primary/10 wedding:focus-visible:ring-wedding-primary-strong"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            Unduh Foto
          </a>
          <button
            type="button"
            onClick={onAddMoment}
            className="flex-1 min-h-[44px] py-2.5 px-3 rounded-full text-xs font-semibold uppercase tracking-wider transition active:scale-95 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:border wedding:border-wedding-accent/70 wedding:hover:!bg-wedding-primary-hover wedding:focus-visible:ring-wedding-primary-strong wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-surface"
            style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            Tambah Momen
          </button>
        </div>
    </>
  );

  const dialog = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-guest-name"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-in wedding:bg-wedding-text/80"
      onClick={onClose}
    >
      {themed ? (
        <StationeryCard className="w-full max-w-sm text-center animate-modal-in" onClick={stop}>
          {content}
        </StationeryCard>
      ) : (
        <div
          className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl p-5 text-center animate-modal-in"
          style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
          onClick={stop}
        >
          {content}
        </div>
      )}
    </div>
  );

  // Portal ke <body>: elemen step beranimasi menyimpan `transform`, yang membuat
  // `position: fixed` relatif ke elemen itu, bukan viewport. Di <body> modal
  // selalu di tengah layar walau galeri di-scroll jauh.
  // Varian `wedding:` butuh leluhur ber-data-theme, jadi saat preset aktif
  // dialog dibungkus elemen pembawa atribut tema.
  if (typeof document === "undefined") return null;
  return createPortal(themed ? <div data-theme="stationery-gold">{dialog}</div> : dialog, document.body);
}
