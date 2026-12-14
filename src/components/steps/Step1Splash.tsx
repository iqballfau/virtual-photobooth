"use client";

import { useEffect, useState } from "react";
import { Mail, Copy, MapPin } from "lucide-react";
import type { EventRecord } from "@/types/booth";
import { getEventDisplay } from "@/lib/eventInfo";
import { resolveThemePreset } from "@/lib/themePresets";
import { StationeryCard } from "@/components/ui/WeddingOrnaments";
import { InvitationDetails } from "@/components/ui/InvitationDetails";

interface Props {
  event: EventRecord;
  onOpen: () => void;
}

export function Step1Splash({ event, onOpen }: Props) {
  const [inApp, setInApp] = useState(false);
  const display = getEventDisplay(event);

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

  const inAppBanner = inApp && (
    <div className="absolute top-0 left-0 right-0 bg-amber-100 text-amber-900 p-3 text-xs flex flex-col items-center gap-2 z-10 shadow wedding:bg-wedding-blush wedding:text-wedding-brown">
      <p>Browser bawaan aplikasi dapat membuat kamera error.</p>
      <button
        type="button"
        onClick={handleCopyLink}
        className="inline-flex items-center justify-center px-4 py-2 min-h-[44px] bg-white text-black font-semibold rounded-full shadow transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:bg-wedding-ivory wedding:text-wedding-brown wedding:focus-visible:ring-wedding-eucalyptus"
      >
        <Copy className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
        Salin Link (Buka di Chrome/Safari)
      </button>
    </div>
  );

  if (resolveThemePreset(event) === "stationery-gold") {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="group min-h-dvh w-full flex flex-col items-center justify-center px-5 py-8 text-center relative text-wedding-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-wedding-eucalyptus"
        aria-label="Ketuk untuk membuka photobooth"
      >
        {inAppBanner}
        <StationeryCard className={`w-full max-w-sm ${inApp ? "mt-24" : ""}`}>
          <InvitationDetails display={display} />
          <span className="mt-6 inline-flex items-center justify-center min-h-[48px] px-6 rounded-full border border-wedding-sage/70 bg-wedding-olive text-wedding-on-dark text-sm font-semibold uppercase tracking-wider shadow-sm transition-colors duration-150 group-hover:bg-wedding-olive-hover group-active:bg-wedding-olive-hover">
            <Mail className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
            Kirim Foto & Doa
          </span>
        </StationeryCard>
        <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.2em] text-wedding-brown">
          Ketuk di mana saja untuk menyapa
        </p>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="min-h-dvh w-full flex flex-col items-center justify-center p-6 text-center transition-all duration-150 active:scale-[0.99] relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
      aria-label="Ketuk untuk membuka photobooth"
    >
      {inAppBanner}

      <p className="text-xs uppercase tracking-[0.25em] opacity-80 mt-10">
        {display.eventLabel ?? "Wedding Memories"}
      </p>
      <h1 className="mt-2 text-3xl font-serif font-bold">{display.coupleName}</h1>
      {display.location && (
        <p className="mt-2 inline-flex items-center text-xs tracking-wider opacity-85">
          <MapPin className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} aria-hidden="true" />
          {display.location}
        </p>
      )}

      <div
        className="mt-10 w-56 h-36 rounded-2xl border-2 flex flex-col items-center justify-center shadow-lg relative transition-transform duration-200"
        style={{
          borderColor: event.theme.textOnDark,
          backgroundColor: "rgba(255,255,255,0.06)",
        }}
      >
        <Mail className="w-10 h-10 mb-1 opacity-90" strokeWidth={1.5} aria-hidden="true" />
        <span className="mt-2 text-xs tracking-widest uppercase opacity-90">{display.dateLabel}</span>
        {display.personalized && (
          <span className="mt-1 text-[10px] tracking-wider opacity-75">Sebuah undangan doa untukmu</span>
        )}
      </div>

      <p className="mt-10 text-xs uppercase tracking-[0.2em] animate-pulse opacity-90">
        Ketuk untuk Membuka
      </p>
      {display.personalized && (
        <p className="mt-3 max-w-xs text-[11px] leading-relaxed opacity-70">
          Dari mana pun kamu berada, ikut rayakan hari bahagia kami.
        </p>
      )}
    </button>
  );
}
