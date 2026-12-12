"use client";

import { Plus, Images, CalendarHeart, MapPin, Clock } from "lucide-react";
import type { EventRecord } from "@/types/booth";
import { getEventDisplay } from "@/lib/eventInfo";

interface Props {
  event: EventRecord;
  onStart: () => void;
  onOpenGallery: () => void;
}

export function Step2Cover({ event, onStart, onOpenGallery }: Props) {
  const display = getEventDisplay(event);

  return (
    <div
      className="min-h-dvh w-full flex flex-col items-center justify-between px-6 py-10 text-center"
      style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
    >
      <div>
        <p className="text-xs uppercase tracking-[0.25em] opacity-80">
          {display.isWedding ? "Intimate Wedding" : "Wedding Memories"}
        </p>
        <h1 className="mt-1 text-2xl font-serif font-bold">{display.coupleName}</h1>
        {display.intro && (
          <p className="mt-3 mx-auto max-w-xs text-sm opacity-85 leading-relaxed">{display.intro}</p>
        )}
      </div>

      <div className="my-6 w-full max-w-xs">
        <div className="overflow-hidden rounded-2xl shadow-xl border border-white/20 aspect-[4/5] bg-black/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={event.coverImageUrl}
            alt={`Foto ${display.coupleName}`}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="mt-4 flex flex-col items-center gap-1.5 text-xs opacity-85">
          <span className="inline-flex items-center uppercase tracking-[0.2em]">
            <CalendarHeart className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            {display.dateLabel}
          </span>
          {display.akadTime && (
            <span className="inline-flex items-center tracking-wider">
              <Clock className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
              Akad Nikah {display.akadTime}
            </span>
          )}
          {display.location && (
            <span className="inline-flex items-center tracking-wider">
              <MapPin className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
              {display.location}
            </span>
          )}
        </div>
        {display.quote && <p className="mt-3 text-sm opacity-90 leading-relaxed italic">{display.quote}</p>}
      </div>

      <div className="w-full max-w-xs flex flex-col gap-3">
        <button
          type="button"
          onClick={onStart}
          className="w-full min-h-[48px] py-3.5 px-4 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md transition active:scale-[0.98] duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
        >
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
          {display.isWedding ? "Kirim Foto & Doa" : "Tambahkan Momen"}
        </button>
        <button
          type="button"
          onClick={onOpenGallery}
          className="w-full min-h-[44px] py-3 px-4 rounded-full font-medium text-sm tracking-wider uppercase border transition active:scale-[0.98] duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          style={{ borderColor: event.theme.textOnDark, color: event.theme.textOnDark }}
        >
          <Images className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
          {display.isWedding ? "Lihat Doa & Kenangan" : "Jelajahi Kenangan"}
        </button>
      </div>
    </div>
  );
}
