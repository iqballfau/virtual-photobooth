"use client";

import { Plus, Images, CalendarHeart, MapPin, Clock } from "lucide-react";
import type { EventRecord } from "@/types/booth";
import { getEventDisplay } from "@/lib/eventInfo";
import { resolveThemePreset } from "@/lib/themePresets";
import { StationeryCard } from "@/components/ui/WeddingOrnaments";
import { InvitationDetails } from "@/components/ui/InvitationDetails";
import { withBasePath } from "@/lib/basePath";

interface Props {
  event: EventRecord;
  onStart: () => void;
  onOpenGallery: () => void;
}

export function Step2Cover({ event, onStart, onOpenGallery }: Props) {
  const display = getEventDisplay(event);

  if (resolveThemePreset(event) === "stationery-gold") {
    return (
      <div className="min-h-dvh w-full flex flex-col items-center justify-center gap-4 px-5 py-4 text-center text-wedding-text">
        <StationeryCard className="w-full max-w-sm">
          <div className="mx-auto mb-2 h-[76px] w-[62px] rounded-t-full border border-wedding-border p-[3px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(event.coverImageUrl)}
              alt={`Foto ${display.coupleName}`}
              className="h-full w-full rounded-t-full object-cover"
            />
          </div>
          <InvitationDetails display={display} />
        </StationeryCard>

        <div className="w-full max-w-sm flex flex-col gap-3">
          <button
            type="button"
            onClick={onStart}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-full border border-wedding-accent/70 bg-wedding-primary-strong text-wedding-on-primary font-semibold text-sm tracking-wider uppercase shadow-sm transition active:scale-[0.98] duration-150 hover:bg-wedding-primary-hover active:bg-wedding-primary-hover inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-wedding-bg focus-visible:ring-wedding-primary-strong"
          >
            <Plus className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
            {display.personalized ? "Kirim Foto & Doa" : "Tambahkan Momen"}
          </button>
          <button
            type="button"
            onClick={onOpenGallery}
            className="w-full min-h-[44px] py-3 px-4 rounded-full border border-wedding-primary/70 text-wedding-primary-ink font-medium text-sm tracking-wider uppercase transition active:scale-[0.98] duration-150 hover:bg-wedding-primary/10 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-primary-strong"
          >
            <Images className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
            {display.personalized ? "Lihat Doa & Kenangan" : "Jelajahi Kenangan"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-dvh w-full flex flex-col items-center justify-between px-6 py-10 text-center"
      style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
    >
      <div>
        <p className="text-xs uppercase tracking-[0.25em] opacity-80">
          {display.eventLabel ?? "Wedding Memories"}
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
            src={withBasePath(event.coverImageUrl)}
            alt={`Foto ${display.coupleName}`}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="mt-4 flex flex-col items-center gap-1.5 text-xs opacity-85">
          <span className="inline-flex items-center uppercase tracking-[0.2em]">
            <CalendarHeart className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            {display.dateLabel}
          </span>
          {display.schedule && (
            <span className="inline-flex items-center tracking-wider">
              <Clock className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
              {display.schedule}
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
          {display.personalized ? "Kirim Foto & Doa" : "Tambahkan Momen"}
        </button>
        <button
          type="button"
          onClick={onOpenGallery}
          className="w-full min-h-[44px] py-3 px-4 rounded-full font-medium text-sm tracking-wider uppercase border transition active:scale-[0.98] duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          style={{ borderColor: event.theme.textOnDark, color: event.theme.textOnDark }}
        >
          <Images className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
          {display.personalized ? "Lihat Doa & Kenangan" : "Jelajahi Kenangan"}
        </button>
      </div>
    </div>
  );
}
