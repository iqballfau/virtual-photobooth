"use client";

import { useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface Props {
  src: string;
  alt: string;
  className?: string;
  /** Kelas untuk kotak placeholder saat gambar gagal dimuat (default: mengikuti className). */
  errorClassName?: string;
  loading?: "lazy" | "eager";
  /** Ukuran intrinsik (px) agar browser bisa memesan ruang sebelum gambar dimuat. */
  width?: number;
  height?: number;
}

/**
 * <img> yang hanya memuat dari `src` (proxy /api/photo). Bila gagal, tampilkan placeholder lokal
 * + tombol "Coba lagi" — tidak pernah memakai URL Drive langsung.
 */
export function SafeImage({ src, alt, className = "", errorClassName, loading, width, height }: Props) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-wedding-beige text-center p-4 min-h-[120px] rounded-xl wedding:bg-wedding-beige ${errorClassName ?? className}`}
        role="img"
        aria-label={alt}
      >
        <AlertCircle className="w-5 h-5 text-wedding-mocha" strokeWidth={1.5} aria-hidden="true" />
        <span className="text-xs text-wedding-brown/90">Foto gagal dimuat</span>
        {/* span (bukan button) agar valid bila dipakai di dalam <button>/<a> */}
        <span
          role="button"
          tabIndex={0}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider underline cursor-pointer py-1.5 px-3 rounded-full text-wedding-olive hover:bg-wedding-taupe/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-eucalyptus wedding:text-wedding-olive wedding:focus-visible:ring-wedding-eucalyptus"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setFailed(false);
            setIsLoaded(false);
            setAttempt((n) => n + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              setFailed(false);
              setIsLoaded(false);
              setAttempt((n) => n + 1);
            }
          }}
        >
          <RefreshCw className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
          Coba lagi
        </span>
      </div>
    );
  }

  const finalSrc = attempt > 0 ? `${src}${src.includes("?") ? "&" : "?"}r=${attempt}` : src;

  return (
    <div className="relative overflow-hidden">
      {!isLoaded && (
        // Placeholder shimmer selama gambar dimuat; animasi mati bila prefers-reduced-motion.
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-wedding-beige animate-pulse motion-reduce:animate-none wedding:bg-wedding-beige ${className}`}
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={finalSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        width={width}
        height={height}
        referrerPolicy="no-referrer"
        className={`${className} transition-opacity duration-300 motion-reduce:transition-none ${isLoaded ? "opacity-100" : "opacity-0"}`}
        onLoad={() => setIsLoaded(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
