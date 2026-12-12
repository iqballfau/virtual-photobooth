"use client";

import { useCallback, useEffect, useState } from "react";
import type { EventRecord, GalleryResponse, MemoryRecord } from "@/types/booth";
import { MemoryDetailModal } from "./MemoryDetailModal";
import { SafeImage } from "@/components/SafeImage";

interface Props {
  event: EventRecord;
  onBack: () => void;
  onAddMoment: () => void;
}

export function GalleryView({ event, onBack, onAddMoment }: Props) {
  const [items, setItems] = useState<MemoryRecord[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<MemoryRecord | null>(null);

  const loadPage = useCallback(
    async (nextPage: number, append: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/gallery?slug=${encodeURIComponent(event.slug)}&page=${nextPage}&limit=12`
        );
        if (!res.ok) throw new Error("Gagal memuat galeri.");
        const data = (await res.json()) as GalleryResponse;
        setItems((prev) => (append ? [...prev, ...data.items] : data.items));
        setPage(data.page);
        setHasMore(data.hasMore);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
      } finally {
        setLoading(false);
      }
    },
    [event.slug]
  );

  useEffect(() => {
    void loadPage(1, false);
  }, [loadPage]);

  return (
    <div
      className="min-h-screen w-full px-5 py-6"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="max-w-3xl mx-auto flex items-center justify-between mb-6">
        <button type="button" onClick={onBack} className="text-sm font-medium opacity-80">
          ← Kembali
        </button>
        <h1 className="text-base font-serif font-bold">Jelajahi Kenangan</h1>
        <button
          type="button"
          onClick={onAddMoment}
          className="px-3 py-1.5 rounded-full text-xs font-semibold"
          style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
        >
          + Foto
        </button>
      </header>

      <div className="max-w-3xl mx-auto">
        {error && <p className="text-center text-sm text-red-700 py-8">{error}</p>}

        {!loading && items.length === 0 && !error && (
          <div className="text-center py-16 opacity-75">
            <p className="text-sm">Belum ada kenangan yang dibagikan.</p>
            <button
              type="button"
              onClick={onAddMoment}
              className="mt-4 px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider"
              style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
            >
              Jadilah yang Pertama
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="group relative rounded-xl overflow-hidden bg-white shadow text-left"
            >
              <SafeImage
                src={`/api/photo/${item.photoDriveId}?w=400&e=${encodeURIComponent(event.slug)}`}
                alt={item.guestName}
                loading="lazy"
                className="w-full aspect-[3/4] object-cover"
              />
              <div className="p-2 flex items-center justify-between gap-1">
                <span className="text-xs font-medium truncate">{item.guestName}</span>
                {item.audioDriveId && <span className="text-xs">🎙️</span>}
              </div>
            </button>
          ))}
        </div>

        {hasMore && (
          <div className="mt-6 text-center">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadPage(page + 1, true)}
              className="px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider border border-black/20 disabled:opacity-50"
            >
              {loading ? "Memuat..." : "Muat Lebih Banyak"}
            </button>
          </div>
        )}
      </div>

      {selected && (
        <MemoryDetailModal
          event={event}
          memory={selected}
          onClose={() => setSelected(null)}
          onAddMoment={() => {
            setSelected(null);
            onAddMoment();
          }}
        />
      )}
    </div>
  );
}