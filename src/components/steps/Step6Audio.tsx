"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
      className="min-h-screen w-full flex flex-col px-6 py-8"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-sm font-medium opacity-80">
          ← Kembali
        </button>
        <span className="text-xs uppercase tracking-widest opacity-60">Langkah 4 / 5</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center max-w-xs w-full mx-auto text-center">
        <p className="text-xs uppercase tracking-[0.2em] opacity-70">Pesan Suara (Opsional)</p>
        <h2 className="mt-2 text-2xl font-serif font-bold">Untuk Mempelai</h2>
        <p className="mt-2 text-xs opacity-75">
          Sampaikan doa & ucapan singkatmu (maks. {LIMITS.maxAudioSeconds} detik).
        </p>

        <div className="mt-8 text-3xl font-mono font-semibold tracking-wider">
          {formatMs(elapsedMs)}
        </div>

        {error && (
          <p className="mt-4 text-xs text-red-700 bg-red-100 px-3 py-2 rounded-lg">{error}</p>
        )}

        {supported && (
          <div className="mt-6">
            {!isRecording ? (
              <button
                type="button"
                onClick={() => void handleStart()}
                className="w-20 h-20 rounded-full text-white text-2xl shadow-lg flex items-center justify-center transition active:scale-95"
                style={{ backgroundColor: event.theme.bgPrimary }}
                aria-label="Mulai Rekam"
              >
                🎙️
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleStop()}
                className="w-20 h-20 rounded-full bg-red-600 text-white text-xs font-bold uppercase tracking-wider shadow-lg animate-pulse flex items-center justify-center"
              >
                Stop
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
            className="w-full py-3.5 rounded-full font-semibold text-sm tracking-wider uppercase shadow-md disabled:opacity-40"
            style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
          >
            {audio ? "Lanjut ke Preview" : "Lewati Tanpa Suara"}
          </button>
        </div>
      </div>
    </div>
  );
}