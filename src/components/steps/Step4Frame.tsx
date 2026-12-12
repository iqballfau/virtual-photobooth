"use client";

import { useState } from "react";
import { FRAMES, DEFAULT_FRAME_ID } from "@/lib/frameConfig";
import type { EventRecord } from "@/types/booth";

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
      className="min-h-screen w-full flex flex-col px-6 py-8"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-sm font-medium opacity-80">
          ← Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60">Langkah 2 / 5</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center max-w-sm w-full mx-auto text-center my-4">
        <h2 className="text-2xl font-serif font-bold">Pilih Bingkai Foto</h2>
        <p className="mt-1 text-xs opacity-70">
          {selected.name} • {selected.slots.length} Pose
        </p>

        <div className="mt-5 h-80 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selected.overlayUrl}
            alt={selected.name}
            className="max-h-full w-auto rounded-lg shadow-lg bg-neutral-200"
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
                className="px-3.5 py-2 rounded-full text-xs font-medium border transition"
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
          className="mt-6 w-full max-w-xs py-3.5 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md"
          style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
        >
          Pilih Bingkai Ini
        </button>
      </div>
    </div>
  );
}