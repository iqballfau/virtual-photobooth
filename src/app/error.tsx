"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { WEDDING } from "@/lib/eventInfo";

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
    <div className="min-h-dvh flex flex-col items-center justify-center p-6 text-center bg-gray-50">
      <AlertCircle className="w-12 h-12 text-amber-700/80 mb-3" strokeWidth={1.5} aria-hidden="true" />
      <h1 className="text-2xl font-serif font-bold text-gray-900">Terjadi Kesalahan</h1>
      <p className="mt-2 text-sm text-gray-600 max-w-sm leading-relaxed">
        Maaf, ada kendala saat memuat photobooth {WEDDING.coupleShort}. Pastikan jaringanmu
        stabil lalu coba lagi. Doa dan kenanganmu sangat berarti bagi kami.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-black text-white rounded-full text-sm font-semibold uppercase tracking-wider transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30"
      >
        <RefreshCw className="w-4 h-4 mr-2" strokeWidth={1.75} aria-hidden="true" />
        Coba Lagi
      </button>
    </div>
  );
}
