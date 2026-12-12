"use client";

import type { EventRecord, MemoryRecord } from "@/types/booth";
import { AudioPreview } from "@/components/AudioPreview";
import { SafeImage } from "@/components/SafeImage";

interface Props {
  event: EventRecord;
  memory: MemoryRecord;
  onClose: () => void;
  onAddMoment: () => void;
}

export function MemoryDetailModal({ event, memory, onClose, onAddMoment }: Props) {
  const fullImg = `/api/photo/${memory.photoDriveId}?w=1600&e=${encodeURIComponent(event.slug)}`;
  const originalImg = `/api/photo/${memory.photoDriveId}?e=${encodeURIComponent(event.slug)}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl p-5 text-center"
        style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="text-left">
            <p className="font-semibold text-sm">{memory.guestName}</p>
            <p className="text-[11px] opacity-60">
              {new Date(memory.createdAt).toLocaleString("id-ID")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/10 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        <SafeImage
          src={fullImg}
          alt={memory.guestName}
          className="max-h-[55vh] w-auto mx-auto rounded-xl shadow"
          errorClassName="h-48 w-full max-w-xs mx-auto rounded-xl"
        />

        {memory.audioDriveId && (
          <div className="mt-4">
            <AudioPreview src={`/api/audio/${memory.audioDriveId}?e=${encodeURIComponent(event.slug)}`} />
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <a
            href={originalImg}
            download={`photobooth-${event.slug}-${memory.id}.jpg`}
            className="flex-1 py-3 bg-black/10 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-black/20"
          >
            Unduh Foto
          </a>
          <button
            type="button"
            onClick={onAddMoment}
            className="flex-1 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider"
            style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
          >
            Tambah Momen
          </button>
        </div>
      </div>
    </div>
  );
}