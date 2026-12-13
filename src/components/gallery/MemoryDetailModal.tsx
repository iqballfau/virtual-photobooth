"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Download, Plus } from "lucide-react";
import type { EventRecord, MemoryRecord } from "@/types/booth";
import { AudioPreview } from "@/components/AudioPreview";
import { SafeImage } from "@/components/SafeImage";

interface Props {
  event: EventRecord;
  memory: MemoryRecord;
  onClose: () => void;
  onAddMoment: () => void;
}

export function MemoryDetailModal({ event, memory, onClose, onAddMoment }: Props) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const fullImg = `/api/photo/${memory.photoDriveId}?w=1600&e=${encodeURIComponent(event.slug)}`;
  const originalImg = `/api/photo/${memory.photoDriveId}?e=${encodeURIComponent(event.slug)}`;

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

  // Dirender lewat portal ke <body>: wrapper langkah di BoothFlow memakai animasi transform,
  // yang menjadikannya containing block bagi `position: fixed` sehingga overlay tidak lagi
  // menempel ke viewport. Modal hanya dirender setelah interaksi, jadi `document` selalu ada.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-guest-name"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl p-5 text-center animate-modal-in"
        style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
        onClick={(e) => e.stopPropagation()}
      >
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
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 -mt-2 rounded-full flex items-center justify-center bg-black/5 hover:bg-black/10 active:scale-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30"
            aria-label="Tutup detail kenangan"
          >
            <X className="w-4 h-4 opacity-80" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <SafeImage
          src={fullImg}
          alt={memory.guestName}
          className="max-h-[55vh] w-auto mx-auto rounded-xl shadow"
          errorClassName="h-48 w-full max-w-xs mx-auto rounded-xl"
        />

        {memory.audioDriveId && (
          <div className="mt-4">
            <AudioPreview src={`/api/audio/${memory.audioDriveId}?e=${encodeURIComponent(event.slug)}`} />
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <a
            href={originalImg}
            download={`photobooth-${event.slug}-${memory.id}.jpg`}
            className="flex-1 min-h-[44px] py-2.5 px-3 bg-black/10 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-black/15 transition active:scale-95 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            Unduh Foto
          </a>
          <button
            type="button"
            onClick={onAddMoment}
            className="flex-1 min-h-[44px] py-2.5 px-3 rounded-full text-xs font-semibold uppercase tracking-wider transition active:scale-95 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20"
            style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            Tambah Momen
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
