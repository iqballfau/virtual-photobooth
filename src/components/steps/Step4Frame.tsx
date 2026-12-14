"use client";

import { useState } from "react";
import { ArrowLeft, LayoutTemplate } from "lucide-react";
import { FRAMES, DEFAULT_FRAME_ID } from "@/lib/frameConfig";
import type { EventRecord } from "@/types/booth";
import { withBasePath } from "@/lib/basePath";

interface Props {
  event: EventRecord;
  initialFrameId: string;
  onBack: () => void;
  onNext: (frameId: string) => void;
}

export function Step4Frame({ event, initialFrameId, onBack, onNext }: Props) {
  const [selectedId, setSelectedId] = useState(initialFrameId || DEFAULT_FRAME_ID);
  const selected = FRAMES.find((f) => f.id === selectedId) ?? FRAMES[0];

  return (
    <div
      className="min-h-dvh w-full flex flex-col px-6 py-6 wedding:!bg-transparent"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center min-h-[44px] min-w-[44px] -ml-2 px-2.5 text-sm font-medium opacity-80 hover:opacity-100 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 rounded-lg wedding:text-wedding-primary-ink wedding:opacity-100 wedding:focus-visible:ring-wedding-primary-strong"
          aria-label="Kembali ke langkah nama"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
          Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60 wedding:font-semibold wedding:text-wedding-earth wedding:opacity-100">Langkah 2 / 5</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center max-w-sm w-full mx-auto text-center my-4">
        <h2 className="text-2xl font-serif font-bold">Pilih Bingkai Foto</h2>
        <p className="mt-1 text-xs opacity-70">
          {selected.name} • {selected.slots.length} Pose
        </p>

        <div className="mt-5 h-80 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath(selected.overlayUrl)}
            alt={selected.name}
            className="max-h-full w-auto rounded-lg shadow-lg bg-neutral-200 object-contain wedding:bg-wedding-surface wedding:ring-1 wedding:ring-wedding-border/60"
          />
        </div>

        <div className="mt-5 flex gap-2 justify-center flex-wrap">
          {FRAMES.map((frame) => {
            const active = frame.id === selected.id;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() => setSelectedId(frame.id)}
                className="min-h-[44px] px-4 py-2.5 rounded-full text-xs font-medium border transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:!border-wedding-earth wedding:focus-visible:ring-wedding-primary-strong"
                style={
                  active
                    ? {
                        backgroundColor: event.theme.bgPrimary,
                        color: event.theme.textOnDark,
                        borderColor: event.theme.bgPrimary,
                      }
                    : {
                        backgroundColor: "transparent",
                        color: event.theme.textOnLight,
                        borderColor: "rgba(0,0,0,0.2)",
                      }
                }
              >
                {frame.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onNext(selected.id)}
          className="mt-6 w-full max-w-xs min-h-[48px] py-3.5 px-4 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md transition active:scale-[0.98] duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:border wedding:border-wedding-accent/70 wedding:hover:!bg-wedding-primary-hover wedding:active:!bg-wedding-primary-hover wedding:focus-visible:ring-wedding-primary-strong wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-bg"
          style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
        >
          <LayoutTemplate className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
          Pilih Bingkai Ini
        </button>
      </div>
    </div>
  );
}
