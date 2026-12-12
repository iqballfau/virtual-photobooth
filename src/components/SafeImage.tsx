"use client";

import { useState } from "react";

interface Props {
  src: string;
  alt: string;
  className?: string;
  /** Kelas untuk kotak placeholder saat gambar gagal dimuat (default: mengikuti className). */
  errorClassName?: string;
  loading?: "lazy" | "eager";
}

/**
 * <img> yang hanya memuat dari `src` (proxy /api/photo). Bila gagal, tampilkan placeholder lokal
 * + tombol "Coba lagi" — tidak pernah memakai URL Drive langsung.
 */
export function SafeImage({ src, alt, className = "", errorClassName, loading }: Props) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-black/5 text-center p-3 ${errorClassName ?? className}`}
        role="img"
        aria-label={alt}
      >
        <span className="text-xs opacity-70">Foto gagal dimuat</span>
        {/* span (bukan button) agar valid bila dipakai di dalam <button>/<a> */}
        <span
          role="button"
          tabIndex={0}
          className="text-[11px] font-semibold uppercase tracking-wider underline cursor-pointer"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              setFailed(false);
              setAttempt((n) => n + 1);
            }
          }}
        >
          Coba lagi
        </span>
      </div>
    );
  }

  const finalSrc = attempt > 0 ? `${src}${src.includes("?") ? "&" : "?"}r=${attempt}` : src;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={finalSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
