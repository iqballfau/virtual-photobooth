"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, RefreshCw, RotateCcw, SwitchCamera, Undo2 } from "lucide-react";
import { captureFromVideo } from "@/lib/canvasMerge";
import { requireFrame, slotAspect } from "@/lib/frameConfig";
import {
  attachStream,
  MediaAccessError,
  openCamera,
  shouldMirror,
  stopStream,
} from "@/lib/mediaUtils";
import type { CapturedPhoto, EventRecord, FacingMode } from "@/types/booth";

interface Props {
  event: EventRecord;
  frameId: string;
  initialPhotos: CapturedPhoto[];
  onBack: () => void;
  onNext: (photos: CapturedPhoto[]) => void;
}

export function Step5Camera({ event, frameId, initialPhotos, onBack, onNext }: Props) {
  const frame = useMemo(() => requireFrame(frameId), [frameId]);
  const totalSlots = frame.slots.length;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const reqIdRef = useRef(0);

  const [facing, setFacing] = useState<FacingMode>("user");
  const [photos, setPhotos] = useState<CapturedPhoto[]>(initialPhotos);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const thumbs = useMemo(
    () => photos.map((p) => URL.createObjectURL(p.blob)),
    [photos]
  );

  useEffect(() => {
    return () => {
      thumbs.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [thumbs]);

  const startCamera = async (mode: FacingMode) => {
    const id = ++reqIdRef.current;
    setCamError(null);
    setIsReady(false);
    stopStream(streamRef.current);
    streamRef.current = null;

    try {
      const stream = await openCamera(mode);
      if (id !== reqIdRef.current) {
        stopStream(stream);
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        await attachStream(videoRef.current, stream);
        setIsReady(true);
      }
    } catch (err) {
      if (id !== reqIdRef.current) return;
      setCamError(
        err instanceof MediaAccessError
          ? err.message
          : "Gagal membuka kamera. Pastikan izin kamera sudah aktif."
      );
    }
  };

  useEffect(() => {
    void startCamera(facing);
    return () => {
      reqIdRef.current++;
      stopStream(streamRef.current);
      streamRef.current = null;
    };
  }, [facing]);

  const handleCapture = async () => {
    if (!isReady || countdown !== null || photos.length >= totalSlots) return;

    for (const n of [3, 2, 1]) {
      setCountdown(n);
      await new Promise((r) => setTimeout(r, 800));
    }
    setCountdown(null);

    if (!videoRef.current) return;
    try {
      const slot = frame.slots[photos.length];
      const shot = await captureFromVideo(videoRef.current, {
        mirror: shouldMirror(facing),
        aspect: slotAspect(slot),
      });
      setPhotos((prev) => [...prev, shot]);
    } catch (err) {
      setCamError(err instanceof Error ? err.message : "Gagal mengambil foto.");
    }
  };

  const removeLastPhoto = () => {
    setPhotos((prev) => prev.slice(0, -1));
  };

  const allCaptured = photos.length >= totalSlots;
  const currentSlotAspect = slotAspect(frame.slots[Math.min(photos.length, totalSlots - 1)]);

  return (
    <div
      className="min-h-dvh w-full flex flex-col px-5 py-6 wedding:!bg-wedding-brown wedding:!text-wedding-on-dark"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center min-h-[44px] min-w-[44px] -ml-2 px-2.5 text-sm font-medium opacity-80 hover:opacity-100 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 rounded-lg wedding:opacity-100 wedding:focus-visible:ring-wedding-blush"
          aria-label="Kembali ke pemilihan bingkai"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
          Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60 wedding:font-semibold wedding:text-wedding-blush wedding:opacity-100">
          Langkah 3 / 5 • Pose {Math.min(photos.length + 1, totalSlots)}/{totalSlots}
        </span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center max-w-sm w-full mx-auto my-4">
        <div 
          className="relative w-full rounded-2xl overflow-hidden bg-black shadow-lg border border-white/20 wedding:bg-wedding-brown wedding:border-wedding-blush/30"
          style={{ aspectRatio: currentSlotAspect }}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
            style={{ transform: shouldMirror(facing) ? "scaleX(-1)" : "none" }}
          />

          <div className="absolute inset-0 pointer-events-none border border-white/20 rounded-2xl mix-blend-overlay" />

          {countdown !== null && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center wedding:bg-wedding-brown/40">
              <span className="text-7xl font-bold text-white drop-shadow-lg">{countdown}</span>
            </div>
          )}

          {camError && (
            <div className="absolute inset-0 bg-black/80 text-white p-6 wedding:bg-wedding-brown/90 flex flex-col items-center justify-center text-center">
              <p className="text-sm leading-relaxed">{camError}</p>
              <button
                type="button"
                onClick={() => void startCamera(facing)}
                className="mt-4 inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider bg-white text-black transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 wedding:bg-wedding-ivory wedding:text-wedding-olive wedding:focus-visible:ring-wedding-blush"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
                Coba Lagi
              </button>
            </div>
          )}
        </div>

        {/* Thumbnail hasil pose */}
        <div className="mt-4 flex gap-2 justify-center">
          {frame.slots.map((_, idx) => (
            <div
              key={idx}
              className="w-16 h-16 rounded-lg border overflow-hidden flex items-center justify-center bg-black/5 wedding:!border-wedding-on-dark/40 wedding:bg-wedding-ivory/10"
              style={{ borderColor: "rgba(0,0,0,0.15)" }}
            >
              {thumbs[idx] ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={thumbs[idx]} alt={`Pose ${idx + 1}`} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs opacity-40">{idx + 1}</span>
              )}
            </div>
          ))}
        </div>

        {/* Kontrol kamera */}
        <div className="mt-5 w-full flex flex-col gap-3">
          {!allCaptured ? (
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
                disabled={countdown !== null}
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2.5 rounded-full text-xs font-medium border border-black/20 transition active:scale-95 duration-150 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:border-wedding-on-dark/40 wedding:focus-visible:ring-wedding-blush"
              >
                <SwitchCamera className="w-4 h-4 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
                Balik Kamera
              </button>

              <button
                type="button"
                onClick={() => void handleCapture()}
                disabled={!isReady || countdown !== null}
                className="w-16 h-16 min-w-[64px] min-h-[64px] rounded-full border-4 border-white shadow-lg flex items-center justify-center disabled:opacity-40 transition active:scale-90 duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/20 wedding:!bg-wedding-ivory wedding:border-wedding-taupe wedding:focus-visible:ring-wedding-blush/60"
                style={{ backgroundColor: event.theme.bgPrimary }}
                aria-label="Ambil Foto"
              >
                <Camera className="w-6 h-6 text-white wedding:text-wedding-olive" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={removeLastPhoto}
                disabled={photos.length === 0 || countdown !== null}
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2.5 rounded-full text-xs font-medium border border-black/20 disabled:opacity-30 transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:border-wedding-on-dark/40 wedding:focus-visible:ring-wedding-blush"
              >
                <Undo2 className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
                Ulangi
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onNext(photos)}
                className="w-full min-h-[48px] py-3.5 px-4 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md transition active:scale-[0.98] duration-150 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:border wedding:border-wedding-sage/70 wedding:hover:!bg-wedding-olive-hover wedding:active:!bg-wedding-olive-hover wedding:focus-visible:ring-wedding-blush wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-brown"
                style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
              >
                Lanjut ke Pesan Suara
                <ArrowRight className="w-4 h-4 ml-2" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPhotos([])}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-full text-xs font-medium opacity-75 hover:opacity-100 transition active:scale-95 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:opacity-90 wedding:focus-visible:ring-wedding-blush"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
                Foto Ulang Semua
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
