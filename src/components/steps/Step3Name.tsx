"use client";

import { useState } from "react";
import type { EventRecord } from "@/types/booth";

interface Props {
  event: EventRecord;
  initialName: string;
  onBack: () => void;
  onNext: (guestName: string) => void;
}

export function Step3Name({ event, initialName, onBack, onNext }: Props) {
  const [name, setName] = useState(initialName);
  const trimmed = name.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    onNext(trimmed);
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col px-6 py-8"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-sm font-medium opacity-80">
          ← Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60">Langkah 1 / 4</span>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex-1 flex flex-col items-center justify-center max-w-xs w-full mx-auto text-center"
      >
        <p className="text-xs uppercase tracking-[0.2em] opacity-70">Dari Siapa Kenangan Ini?</p>
        <h2 className="mt-2 text-2xl font-serif font-bold">Tuliskan Namamu</h2>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama kamu..."
          maxLength={40}
          autoFocus
          className="mt-6 w-full px-4 py-3.5 rounded-xl border text-center text-base bg-white focus:outline-none focus:ring-2"
          style={{ borderColor: event.theme.accent }}
        />

        <button
          type="submit"
          disabled={!trimmed}
          className="mt-6 w-full py-3.5 rounded-full font-semibold text-sm tracking-wider uppercase transition disabled:opacity-40"
          style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
        >
          Selanjutnya
        </button>
      </form>
    </div>
  );
}