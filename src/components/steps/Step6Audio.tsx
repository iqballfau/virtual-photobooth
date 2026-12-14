"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Mic, Square } from "lucide-react";
import {
  AudioRecorderHandle,
  isAudioRecordingSupported,
  MediaAccessError,
  startAudioRecording,
} from "@/lib/mediaUtils";
import { LIMITS } from "@/lib/uploadClient";
import type { EventRecord, RecordedAudio } from "@/types/booth";
import { AudioPreview } from "@/components/AudioPreview";

interface Props {
  event: EventRecord;
  initialAudio: RecordedAudio | null;
  onBack: () => void;
  onNext: (audio: RecordedAudio | null) => void;
}

function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function Step6Audio({ event, initialAudio, onBack, onNext }: Props) {
  const handleRef = useRef<AudioRecorderHandle | null>(null);

  const [audio, setAudio] = useState<RecordedAudio | null>(initialAudio);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(initialAudio?.durationMs ?? 0);
  const [error, setError] = useState<string | null>(null);
  const supported = useMemo(() => isAudioRecordingSupported(), []);

  useEffect(() => {
    return () => {
      handleRef.current?.cancel();
    };
  }, []);

  const handleStart = async () => {
    setError(null);
    setAudio(null);
    setElapsedMs(0);

    try {
      const handle = await startAudioRecording({
        maxSeconds: LIMITS.maxAudioSeconds,
        onTick: (ms) => setElapsedMs(ms),
        onAutoStop: (recorded) => {
          handleRef.current = null;
          setIsRecording(false);
          setAudio(recorded);
          setElapsedMs(recorded.durationMs);
        },
      });
      handleRef.current = handle;
      setIsRecording(true);
    } catch (err) {
      setError(
        err instanceof MediaAccessError
          ? err.message
          : "Tidak bisa merekam suara. Kamu tetap bisa lanjut tanpa suara."
      );
    }
  };

  const handleStop = async () => {
    if (!handleRef.current) return;
    try {
      const recorded = await handleRef.current.stop();
      handleRef.current = null;
      setIsRecording(false);
      setAudio(recorded);
      setElapsedMs(recorded.durationMs);
    } catch (err) {
      handleRef.current = null;
      setIsRecording(false);
      setError(err instanceof Error ? err.message : "Rekaman gagal.");
    }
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
          aria-label="Kembali ke langkah foto"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
          Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60 wedding:font-semibold wedding:text-wedding-brown wedding:opacity-100">Langkah 4 / 5</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center max-w-xs w-full mx-auto text-center">
        <p className="text-xs uppercase tracking-[0.2em] opacity-70 wedding:font-semibold wedding:text-wedding-brown wedding:opacity-100">Pesan Suara (Opsional)</p>
        <h2 className="mt-2 text-2xl font-serif font-bold">Untuk Mempelai</h2>
        <p className="mt-2 text-xs opacity-75">
          Sampaikan doa & ucapan singkatmu (maks. {LIMITS.maxAudioSeconds} detik).
        </p>

        <div className="mt-8 text-3xl font-mono font-semibold tracking-wider wedding:text-wedding-olive">
          {formatMs(elapsedMs)}
        </div>

        {error && (
          <p className="mt-4 text-xs text-red-700 bg-red-100 px-3 py-2 rounded-lg wedding:text-wedding-brown wedding:bg-wedding-blush/60">{error}</p>
        )}

        {supported && (
          <div className="mt-6 flex justify-center">
            {!isRecording ? (
              <button
                type="button"
                onClick={() => void handleStart()}
                className="w-20 h-20 min-w-[80px] min-h-[80px] rounded-full text-white shadow-xl flex items-center justify-center transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/20 wedding:text-wedding-on-dark wedding:border wedding:border-wedding-sage/70 wedding:hover:!bg-wedding-olive-hover wedding:active:!bg-wedding-olive-hover wedding:focus-visible:ring-wedding-eucalyptus/40"
                style={{ backgroundColor: event.theme.bgPrimary }}
                aria-label="Mulai Rekam Suara"
              >
                <Mic className="w-8 h-8" strokeWidth={1.5} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleStop()}
                className="w-20 h-20 min-w-[80px] min-h-[80px] rounded-full bg-red-600 text-white shadow-xl animate-pulse flex flex-col items-center justify-center transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-400 wedding:bg-wedding-brown wedding:text-wedding-on-dark wedding:focus-visible:ring-wedding-dusty"
                aria-label="Hentikan Rekaman"
              >
                <Square className="w-5 h-5 fill-current mb-0.5" strokeWidth={1.5} aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wider">Stop</span>
              </button>
            )}
          </div>
        )}

        {audio && !isRecording && (
          <div className="mt-6 w-full">
            <AudioPreview blob={audio.blob} durationMs={audio.durationMs} />
          </div>
        )}

        <div className="mt-8 w-full flex flex-col gap-2.5">
          <button
            type="button"
            disabled={isRecording}
            onClick={() => onNext(audio)}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md transition active:scale-[0.98] duration-150 disabled:opacity-40 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:border wedding:border-wedding-sage/70 wedding:hover:!bg-wedding-olive-hover wedding:active:!bg-wedding-olive-hover wedding:focus-visible:ring-wedding-eucalyptus wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-ivory wedding:disabled:!bg-wedding-taupe wedding:disabled:!text-wedding-brown wedding:disabled:!border-wedding-taupe wedding:disabled:!opacity-100"
            style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
          >
            {audio ? "Lanjut ke Preview" : "Lewati Tanpa Suara"}
            <ArrowRight className="w-4 h-4 ml-2" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
