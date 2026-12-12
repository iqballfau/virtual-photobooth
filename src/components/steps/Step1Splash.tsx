"use client";

import { useEffect, useState } from "react";
import type { EventRecord } from "@/types/booth";

interface Props {
  event: EventRecord;
  onOpen: () => void;
}

export function Step1Splash({ event, onOpen }: Props) {
  const [inApp, setInApp] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || navigator.vendor || (window as any).opera;
    if (/(FBAN|FBAV|Instagram|Line|TikTok|MicroMessenger|WeChat)/i.test(ua)) {
      setInApp(true);
    }
  }, []);

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(window.location.href);
    alert("Link disalin! Buka di browser Chrome atau Safari.");
  };

  return (
    <button
      type="button"
      onClick={onOpen}
      className="min-h-screen w-full flex flex-col items-center justify-center p-6 text-center transition-opacity active:opacity-90 relative"
      style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
    >
      {inApp && (
        <div className="absolute top-0 left-0 right-0 bg-amber-100 text-amber-900 p-3 text-xs flex flex-col items-center gap-2 z-10 shadow">
          <p>Browser bawaan aplikasi dapat membuat kamera error.</p>
          <button
            onClick={handleCopyLink}
            className="px-4 py-1.5 bg-white text-black font-semibold rounded-full shadow"
          >
            Salin Link (Buka di Chrome/Safari)
          </button>
        </div>
      )}

      <p className="text-xs uppercase tracking-[0.25em] opacity-80 mt-10">Wedding Memories</p>
      <h1 className="mt-2 text-3xl font-serif font-bold">{event.title.replace(/^Wedding Memories:\s*/i, "")}</h1>

      <div
        className="mt-10 w-56 h-36 rounded-xl border-2 flex flex-col items-center justify-center shadow-lg relative"
        style={{
          borderColor: event.theme.textOnDark,
          backgroundColor: "rgba(255,255,255,0.06)",
        }}
      >
        <span className="text-4xl">✉️</span>
        <span className="mt-2 text-xs tracking-widest uppercase opacity-90">{event.eventDate}</span>
      </div>

      <p className="mt-10 text-xs uppercase tracking-[0.2em] animate-pulse opacity-90">
        Ketuk untuk Membuka
      </p>
    </button>
  );
}