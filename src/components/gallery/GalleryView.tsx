"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Plus, Mic, Images, Loader2 } from "lucide-react";
import type { EventRecord, GalleryResponse, MemoryRecord } from "@/types/booth";
import { MemoryDetailModal } from "./MemoryDetailModal";
import { SafeImage } from "@/components/SafeImage";
import { getEventDisplay } from "@/lib/eventInfo";
import { resolveThemePreset } from "@/lib/themePresets";
import { BotanicalDivider } from "@/components/ui/WeddingOrnaments";
import { withBasePath } from "@/lib/basePath";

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
  const display = getEventDisplay(event);
  const themed = resolveThemePreset(event) === "stationery-gold";

  const loadPage = useCallback(
    async (nextPage: number, append: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          withBasePath(`/api/gallery?slug=${encodeURIComponent(event.slug)}&page=${nextPage}&limit=12`)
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
      className="min-h-dvh w-full px-5 py-6 wedding:!bg-transparent"
      style={{ backgroundColor: event.theme.bgSurface, color: event.theme.textOnLight }}
    >
      <header className="max-w-3xl mx-auto flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center min-h-[44px] min-w-[44px] -ml-2 px-2.5 text-sm font-medium opacity-80 hover:opacity-100 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 rounded-lg wedding:text-wedding-maroon wedding:opacity-100 wedding:focus-visible:ring-wedding-maroon"
          aria-label="Kembali ke halaman utama"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
          Kembali
        </button>
        <div className="text-center">
          <h1 className="text-base font-serif font-bold wedding:text-lg wedding:text-wedding-maroon">Doa & Kenangan</h1>
          <p className="text-[10px] uppercase tracking-[0.2em] opacity-60 wedding:font-semibold wedding:text-wedding-gold-deep wedding:opacity-100">{display.coupleName}</p>
        </div>
        <button
          type="button"
          onClick={onAddMoment}
          className="inline-flex items-center min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-sm transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:border wedding:border-wedding-gold-soft/70 wedding:hover:!bg-wedding-maroon-deep wedding:active:!bg-wedding-maroon-deep wedding:focus-visible:ring-wedding-maroon wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-linen"
          style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
        >
          <Plus className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} aria-hidden="true" />
          Foto
        </button>
      </header>
      {themed && <BotanicalDivider width={200} className="-mt-3 mb-6" />}

      <div className="max-w-3xl mx-auto">
        {error && <p className="text-center text-sm text-red-700 py-8">{error}</p>}

        {!loading && items.length === 0 && !error && (
          <div className="text-center py-16 opacity-75">
            <Images className="w-12 h-12 mx-auto mb-3 opacity-40" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-sm">Belum ada doa dan kenangan yang dibagikan.</p>
            {display.personalized && (
              <p className="mt-1 text-xs opacity-80 max-w-xs mx-auto leading-relaxed">
                Kirimkan foto dan pesan suaramu untuk {display.coupleName}, jadilah yang pertama menitipkan doa.
              </p>
            )}
            <button
              type="button"
              onClick={onAddMoment}
              className="mt-4 min-h-[44px] px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center transition active:scale-95 duration-150 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:border wedding:border-wedding-gold-soft/70 wedding:hover:!bg-wedding-maroon-deep wedding:active:!bg-wedding-maroon-deep wedding:focus-visible:ring-wedding-maroon wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-linen"
              style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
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
              className="group relative rounded-xl overflow-hidden bg-white shadow-sm border border-black/5 text-left transition active:scale-[0.98] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:rounded-md wedding:bg-wedding-cream wedding:p-1 wedding:border-wedding-gold/60 wedding:focus-visible:ring-wedding-maroon"
            >
              <SafeImage
                src={withBasePath(`/api/photo/${item.photoDriveId}?w=400&e=${encodeURIComponent(event.slug)}`)}
                alt={item.guestName}
                loading="lazy"
                className="w-full aspect-[3/4] object-cover"
              />
              <div className="p-2.5 flex items-center justify-between gap-1.5">
                <span className="text-xs font-medium truncate">{item.guestName}</span>
                {item.audioDriveId && (
                  <span className="inline-flex items-center text-xs opacity-70" title="Ada rekaman suara">
                    <Mic className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                )}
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
              className="min-h-[44px] px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider border border-black/20 disabled:opacity-50 inline-flex items-center justify-center transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:border-wedding-maroon/70 wedding:text-wedding-maroon wedding:focus-visible:ring-wedding-maroon"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                  Memuat...
                </>
              ) : (
                "Muat Lebih Banyak"
              )}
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
