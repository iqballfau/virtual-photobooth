"use client";

import { useEffect } from "react";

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
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-gray-50">
      <h1 className="text-2xl font-bold text-gray-900">Terjadi Kesalahan</h1>
      <p className="mt-2 text-sm text-gray-600 max-w-sm">
        Sistem tidak dapat memproses permintaanmu. Pastikan jaringan stabil.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 px-6 py-2 bg-black text-white rounded-full text-sm font-semibold uppercase tracking-wider"
      >
        Coba Lagi
      </button>
    </div>
  );
}
