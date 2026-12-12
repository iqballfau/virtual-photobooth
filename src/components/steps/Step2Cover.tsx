"use client";

import type { EventRecord } from "@/types/booth";

interface Props {
  event: EventRecord;
  onStart: () => void;
  onOpenGallery: () => void;
}

export function Step2Cover({ event, onStart, onOpenGallery }: Props) {
  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-between px-6 py-10 text-center"
      style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
    >
      <div>
        <p className="text-xs uppercase tracking-[0.25em] opacity-80">Wedding Memories</p>
        <h1 className="mt-1 text-2xl font-serif font-bold">
          {event.title.replace(/^Wedding Memories:\s*/i, "")}
        </h1>
      </div>

      <div className="my-6 w-full max-w-xs">
        <div className="overflow-hidden rounded-2xl shadow-xl border border-white/20 aspect-[4/5] bg-black/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={event.coverImageUrl}
            alt={event.title}
            className="w-full h-full object-cover"
          />
        </div>
        <p className="mt-4 text-xs uppercase tracking-[0.2em] opacity-80">{event.eventDate}</p>
        <p className="mt-2 text-sm opacity-90 leading-relaxed">{event.quote}</p>
      </div>

      <div className="w-full max-w-xs flex flex-col gap-3">
        <button
          type="button"
          onClick={onStart}
          className="w-full py-3.5 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md transition active:scale-[0.98]"
          style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
        >
          Tambahkan Momen
        </button>
        <button
          type="button"
          onClick={onOpenGallery}
          className="w-full py-3 rounded-full font-medium text-sm tracking-wider uppercase border transition active:scale-[0.98]"
          style={{ borderColor: event.theme.textOnDark, color: event.theme.textOnDark }}
        >
          Jelajahi Kenangan
        </button>
      </div>
    </div>
  );
}