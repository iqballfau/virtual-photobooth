"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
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
      className="min-h-dvh w-full flex flex-col px-6 py-6 wedding:!bg-transparent"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center min-h-[44px] min-w-[44px] -ml-2 px-2.5 text-sm font-medium opacity-80 hover:opacity-100 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 rounded-lg wedding:text-wedding-olive wedding:opacity-100 wedding:focus-visible:ring-wedding-eucalyptus"
          aria-label="Kembali ke halaman utama"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
          Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60 wedding:font-semibold wedding:text-wedding-brown wedding:opacity-100">Langkah 1 / 5</span>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex-1 flex flex-col items-center justify-center max-w-xs w-full mx-auto text-center"
      >
        <p className="text-xs uppercase tracking-[0.2em] opacity-70 wedding:font-semibold wedding:text-wedding-brown wedding:opacity-100">Dari Siapa Kenangan Ini?</p>
        <h2 className="mt-2 text-2xl font-serif font-bold">Tuliskan Namamu</h2>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama kamu..."
          maxLength={40}
          autoFocus
          className="mt-6 w-full min-h-[48px] px-4 py-3 rounded-xl border text-center text-base bg-white focus:outline-none focus:ring-2 shadow-sm transition wedding:bg-wedding-ivory wedding:placeholder:text-wedding-brown/90 wedding:focus:!border-wedding-eucalyptus wedding:focus:ring-wedding-sage"
          style={{ borderColor: event.theme.accent }}
        />

        <button
          type="submit"
          disabled={!trimmed}
          className="mt-6 w-full min-h-[48px] py-3.5 px-4 rounded-full font-semibold text-sm tracking-wider uppercase transition active:scale-[0.98] duration-150 disabled:opacity-40 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 shadow-md wedding:border wedding:border-wedding-sage/70 wedding:hover:!bg-wedding-olive-hover wedding:active:!bg-wedding-olive-hover wedding:focus-visible:ring-wedding-eucalyptus wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-ivory wedding:disabled:!bg-wedding-taupe wedding:disabled:!text-wedding-brown wedding:disabled:!border-wedding-taupe wedding:disabled:!opacity-100"
          style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
        >
          Selanjutnya
          <ArrowRight className="w-4 h-4 ml-2" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
