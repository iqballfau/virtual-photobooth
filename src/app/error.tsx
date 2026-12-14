"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { WEDDING } from "@/lib/eventInfo";
import { BotanicalBackdrop, StationeryCard } from "@/components/ui/WeddingOrnaments";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("ErrorBoundary caught:", error);
  }, [error]);

  return (
    <div data-theme="stationery-gold" className="min-h-dvh flex items-center justify-center p-5 text-center">
      <BotanicalBackdrop />
      <StationeryCard className="w-full max-w-sm">
      <AlertCircle className="w-10 h-10 mx-auto mb-3 text-wedding-earth" strokeWidth={1.5} aria-hidden="true" />
      <h1 className="text-2xl font-serif font-bold text-wedding-primary-ink">Terjadi Kesalahan</h1>
      <p className="mt-2 text-sm leading-relaxed text-wedding-text/80">
        Maaf, ada kendala saat memuat photobooth {WEDDING.coupleShort}. Pastikan jaringanmu
        stabil lalu coba lagi. Doa dan kenanganmu sangat berarti bagi kami.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full border border-wedding-accent/70 bg-wedding-primary-strong text-wedding-on-primary text-sm font-semibold uppercase tracking-wider transition active:scale-95 hover:bg-wedding-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-primary-strong focus-visible:ring-offset-2 focus-visible:ring-offset-wedding-surface"
      >
        <RefreshCw className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
        Coba Lagi
      </button>
      </StationeryCard>
    </div>
  );
}
