"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Pause, Loader2 } from "lucide-react";

export interface AudioPreviewProps {
  src?: string;
  blob?: Blob | null;
  durationMs?: number;
  className?: string;
}

export function AudioPreview({ src, blob, durationMs, className = "" }: AudioPreviewProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [actualDuration, setActualDuration] = useState(durationMs ?? 0);

  // Blob URL dikelola secara eksklusif di dalam AudioPreview
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  // Status error pemutaran aktif (hanya tampil setelah interaksi pengguna)
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  /** Indikator visual saja: audio sedang dimuat/buffering setelah tombol putar ditekan. */
  const [buffering, setBuffering] = useState(false);
  const [technicalDetails, setTechnicalDetails] = useState<string | null>(null);
  const [isDebug, setIsDebug] = useState(false);

  const playTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Deteksi mode debug di client
  useEffect(() => {
    setIsDebug(
      typeof window !== "undefined" &&
        (window.location.search.includes("debug=1") || process.env.NODE_ENV !== "production")
    );
  }, []);

  // 1. Kelola siklus hidup blob URL dengan tunda pencabutan (1000ms)
  useEffect(() => {
    if (!blob) {
      setBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);

    return () => {
      // Tunda pencabutan agar elemen audio yang sedang membaca buffer tidak terputus
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    };
  }, [blob]);

  const effectiveSrc = blob ? blobUrl : src && src.trim() ? src.trim() : null;

  // Format menit:detik
  const formatMs = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const clearError = () => {
    setHasPlaybackError(false);
    setTechnicalDetails(null);
    if (playTimeoutRef.current) {
      clearTimeout(playTimeoutRef.current);
      playTimeoutRef.current = null;
    }
  };

  // Reset state saat sumber audio berubah
  useEffect(() => {
    clearError();
    setProgress(0);
    setPlaying(false);
    setBuffering(false);
    if (durationMs) setActualDuration(durationMs);
  }, [effectiveSrc, durationMs]);

  // Pasang event listener pada elemen audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !effectiveSrc) return;

    const onTimeUpdate = () => {
      // timeupdate menandakan pemutaran berjalan: hapus watchdog dan error
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
        playTimeoutRef.current = null;
      }
      setHasPlaybackError(false);
      setTechnicalDetails(null);
      setBuffering(false);

      const curMs = audio.currentTime * 1000;
      setProgress(actualDuration > 0 ? Math.min(Math.max(0, curMs), actualDuration) : Math.max(0, curMs));
    };

    const onLoadedMetadata = () => {
      clearError();
      if (!durationMs && Number.isFinite(audio.duration) && audio.duration < 300) {
        setActualDuration(audio.duration * 1000);
      }
    };

    const onCanPlay = () => {
      clearError();
    };

    const onPlaying = () => {
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
        playTimeoutRef.current = null;
      }
      clearError();
      setBuffering(false);
      setPlaying(true);
    };

    const onWaiting = () => {
      setBuffering(true);
    };

    const onEnded = () => {
      setBuffering(false);
      setPlaying(false);
      setProgress(0);
      audio.currentTime = 0;
    };

    const onPause = () => {
      setBuffering(false);
      setPlaying(false);
    };

    const onError = () => {
      // Event error pasif dari <audio>: HANYA catat di console.debug, TIDAK tampil di UI
      console.debug("[AudioPreview] audio error event (passive):", {
        code: audio.error?.code,
        message: audio.error?.message,
        currentSrc: audio.currentSrc,
        readyState: audio.readyState,
        networkState: audio.networkState,
      });
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
        playTimeoutRef.current = null;
      }
    };
  }, [effectiveSrc, actualDuration, durationMs]);

  const triggerPlaybackError = (audio: HTMLAudioElement, errorDetail: string) => {
    setPlaying(false);
    setBuffering(false);
    setHasPlaybackError(true);
    const tech = `Code: ${audio.error?.code ?? "-"} (${errorDetail}), Ready: ${audio.readyState}, Net: ${audio.networkState}`;
    setTechnicalDetails(tech);
    console.debug("[AudioPreview] Active playback failure:", {
      detail: errorDetail,
      code: audio.error?.code,
      message: audio.error?.message,
      currentSrc: audio.currentSrc,
      readyState: audio.readyState,
      networkState: audio.networkState,
    });
  };

  const startPlayback = (audio: HTMLAudioElement) => {
    clearError();
    setBuffering(true);

    // Watchdog 3 detik: jika tidak ada playing/timeupdate DAN audio.error ada
    playTimeoutRef.current = setTimeout(() => {
      if (audio.error) {
        triggerPlaybackError(audio, `Watchdog 3s timeout with audio error ${audio.error.code}`);
      }
    }, 3000);

    audio
      .play()
      .then(() => {
        setPlaying(true);
      })
      .catch((err: unknown) => {
        if (playTimeoutRef.current) {
          clearTimeout(playTimeoutRef.current);
          playTimeoutRef.current = null;
        }
        setBuffering(false);
        const errName = err instanceof Error ? err.name : "";
        if (errName === "AbortError") {
          return;
        }
        triggerPlaybackError(audio, err instanceof Error ? `${err.name}: ${err.message}` : String(err));
      });
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !effectiveSrc) return;

    if (playing) {
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
        playTimeoutRef.current = null;
      }
      audio.pause();
      setPlaying(false);
      setBuffering(false);
    } else {
      if (hasPlaybackError) {
        audio.src = effectiveSrc;
        audio.load();
      }
      startPlayback(audio);
    }
  };

  const handleRetry = () => {
    const audio = audioRef.current;
    if (!audio || !effectiveSrc) return;
    clearError();
    audio.src = effectiveSrc;
    audio.load();
    startPlayback(audio);
  };

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {/* Jangan pernah me-render <audio> tanpa src yang valid */}
      {effectiveSrc && (
        <audio
          ref={audioRef}
          src={effectiveSrc}
          preload="metadata"
          playsInline
          className="hidden"
        />
      )}

      <div className="flex items-center gap-3 bg-wedding-beige p-3 rounded-xl wedding:bg-wedding-beige wedding:border wedding:border-wedding-taupe">
        <button
          type="button"
          onClick={togglePlay}
          disabled={!effectiveSrc}
          className="w-11 h-11 min-w-[44px] min-h-[44px] flex-shrink-0 flex items-center justify-center bg-wedding-olive text-wedding-on-dark rounded-full disabled:opacity-40 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-eucalyptus wedding:bg-wedding-olive wedding:text-wedding-on-dark wedding:hover:bg-wedding-olive-hover wedding:focus-visible:ring-wedding-eucalyptus wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-beige"
          aria-label={buffering ? "Memuat suara" : playing ? "Jeda suara" : "Putar suara"}
          aria-busy={buffering}
        >
          {buffering ? (
            <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" strokeWidth={1.75} aria-hidden="true" />
          ) : playing ? (
            <Pause className="w-4 h-4 fill-current" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
        <div className="flex-1">
          <div className="w-full h-2 bg-wedding-taupe/50 rounded-full overflow-hidden relative wedding:bg-wedding-taupe/50">
            <div
              className="absolute top-0 left-0 h-full bg-wedding-eucalyptus transition-all duration-100 ease-linear wedding:bg-wedding-eucalyptus"
              style={{
                width: actualDuration > 0 ? `${Math.min(100, (progress / actualDuration) * 100)}%` : "0%",
              }}
            />
          </div>
          <div className="flex justify-between text-[10px] uppercase font-semibold text-wedding-brown/90 mt-1">
            <span>{buffering ? "Memuat…" : formatMs(progress)}</span>
            <span>{actualDuration > 0 ? formatMs(actualDuration) : "--:--"}</span>
          </div>
        </div>
      </div>

      {hasPlaybackError && (
        <div className="flex flex-col items-center gap-1 mt-1">
          <p className="text-[11px] text-wedding-brown text-center font-medium wedding:text-wedding-brown">
            Suara belum bisa diputar. Ketuk lagi untuk mencoba.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="text-[11px] font-semibold underline text-wedding-olive hover:text-wedding-olive-hover py-1 px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-eucalyptus rounded wedding:text-wedding-olive wedding:hover:text-wedding-olive-hover wedding:focus-visible:ring-wedding-eucalyptus"
          >
            Coba lagi
          </button>
          {isDebug && technicalDetails && (
            <p className="text-[9px] text-wedding-brown font-mono text-center mt-0.5 wedding:text-wedding-brown">
              [Debug] {technicalDetails}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
