"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Plus, Mic, Images, Loader2, RefreshCw } from "lucide-react";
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

/** Jumlah tile pertama yang dimuat segera (layar pertama); sisanya lazy. */
const EAGER_TILES = 4;
/** Jumlah kotak skeleton saat galeri pertama kali dimuat (2 baris di HP, 2 baris di layar lebar). */
const SKELETON_TILES = 6;

const preloaded = new Set<string>();
/** Mulai unduh foto resolusi penuh sebelum viewer dibuka (saat tile disentuh/di-hover). */
function preloadImage(url: string) {
  if (typeof window === "undefined" || preloaded.has(url)) return;
  preloaded.add(url);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
}

const fullPhotoUrl = (item: MemoryRecord, slug: string) =>
  withBasePath(`/api/photo/${item.photoDriveId}?w=1600&e=${encodeURIComponent(slug)}`);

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
        setError(null);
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
          className="inline-flex items-center min-h-[44px] min-w-[44px] -ml-2 px-2.5 text-sm font-medium opacity-80 hover:opacity-100 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 rounded-lg wedding:text-wedding-primary-ink wedding:opacity-100 wedding:focus-visible:ring-wedding-primary-strong"
          aria-label="Kembali ke halaman utama"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
          Kembali
        </button>
        <div className="text-center">
          <h1 className="text-base font-serif font-bold wedding:text-lg wedding:text-wedding-primary-ink">Doa & Kenangan</h1>
          <p className="text-[10px] uppercase tracking-[0.2em] opacity-60 wedding:font-semibold wedding:text-wedding-earth wedding:opacity-100">{display.coupleName}</p>
        </div>
        <button
          type="button"
          onClick={onAddMoment}
          className="inline-flex items-center min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-sm transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:border wedding:border-wedding-accent/70 wedding:hover:!bg-wedding-primary-hover wedding:active:!bg-wedding-primary-hover wedding:focus-visible:ring-wedding-primary-strong wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-bg"
          style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
        >
          <Plus className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} aria-hidden="true" />
          Foto
        </button>
      </header>
      {themed && <BotanicalDivider width={200} className="-mt-3 mb-6" />}

      <div className="max-w-3xl mx-auto">
        {loading && items.length === 0 && !error && (
          // Loading awal: teks status + kerangka grid dengan ukuran sama seperti tile asli (tanpa layout shift).
          <div role="status" aria-live="polite">
            <p className="mb-4 flex items-center justify-center gap-2 text-sm opacity-75 wedding:text-wedding-text/80 wedding:opacity-100">
              <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none wedding:text-wedding-primary-ink" strokeWidth={1.75} aria-hidden="true" />
              Memuat doa &amp; kenangan…
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" aria-hidden="true">
              {Array.from({ length: SKELETON_TILES }, (_, i) => (
                <div
                  key={i}
                  className="rounded-xl overflow-hidden bg-white shadow-sm border border-black/5 wedding:rounded-md wedding:bg-wedding-surface wedding:p-1 wedding:border-wedding-border/60"
                >
                  <div className="w-full aspect-[3/4] bg-neutral-200/60 animate-pulse motion-reduce:animate-none wedding:bg-wedding-bg" />
                  <div className="p-2.5">
                    <div className="h-3 w-2/3 rounded-full bg-neutral-200/80 animate-pulse motion-reduce:animate-none wedding:bg-wedding-bg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && items.length === 0 && (
          <div role="alert" className="text-center py-12">
            <Images className="w-12 h-12 mx-auto mb-3 opacity-40 wedding:text-wedding-primary-ink wedding:opacity-60" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-sm font-medium">Doa &amp; kenangan belum bisa dimuat.</p>
            <p className="mt-1 text-xs opacity-75 max-w-xs mx-auto leading-relaxed wedding:text-wedding-text/80 wedding:opacity-100">
              Periksa koneksi internetmu, lalu coba lagi.
            </p>
            <button
              type="button"
              onClick={() => void loadPage(1, false)}
              className="mt-4 min-h-[44px] px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider border border-black/20 inline-flex items-center transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:border-wedding-primary/70 wedding:text-wedding-primary-ink wedding:hover:bg-wedding-primary/10 wedding:focus-visible:ring-wedding-primary-strong"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
              Coba lagi
            </button>
          </div>
        )}

        {!loading && items.length === 0 && !error && (
          <div className="text-center py-16 opacity-75">
            <Images className="w-12 h-12 mx-auto mb-3 opacity-40" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-sm">Belum ada doa, jadilah yang pertama.</p>
            {display.personalized && (
              <p className="mt-1 text-xs opacity-80 max-w-xs mx-auto leading-relaxed">
                Kirimkan foto dan pesan suaramu untuk {display.coupleName}.
              </p>
            )}
            <button
              type="button"
              onClick={onAddMoment}
              className="mt-4 min-h-[44px] px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center transition active:scale-95 duration-150 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 wedding:border wedding:border-wedding-accent/70 wedding:hover:!bg-wedding-primary-hover wedding:active:!bg-wedding-primary-hover wedding:focus-visible:ring-wedding-primary-strong wedding:focus-visible:ring-offset-2 wedding:focus-visible:ring-offset-wedding-bg"
              style={{ backgroundColor: event.theme.bgPrimary, color: event.theme.textOnDark }}
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
              Jadilah yang Pertama
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              onPointerEnter={() => preloadImage(fullPhotoUrl(item, event.slug))}
              onPointerDown={() => preloadImage(fullPhotoUrl(item, event.slug))}
              onFocus={() => preloadImage(fullPhotoUrl(item, event.slug))}
              className="group relative rounded-xl overflow-hidden bg-white shadow-sm border border-black/5 text-left transition active:scale-[0.98] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:rounded-md wedding:bg-wedding-surface wedding:p-1 wedding:border-wedding-border/60 wedding:focus-visible:ring-wedding-primary-strong"
            >
              <SafeImage
                src={withBasePath(`/api/photo/${item.photoDriveId}?w=400&e=${encodeURIComponent(event.slug)}`)}
                alt={item.guestName}
                loading={index < EAGER_TILES ? "eager" : "lazy"}
                width={400}
                height={533}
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

        {error && items.length > 0 && (
          <p role="alert" className="mt-6 text-center text-xs text-red-700 wedding:text-wedding-primary-ink">
            Gagal memuat lebih banyak. Ketuk &ldquo;Muat Lebih Banyak&rdquo; untuk mencoba lagi.
          </p>
        )}

        {hasMore && (
          <div className="mt-6 text-center">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadPage(page + 1, true)}
              className="min-h-[44px] px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider border border-black/20 disabled:opacity-50 inline-flex items-center justify-center transition active:scale-95 duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 wedding:border-wedding-primary/70 wedding:text-wedding-primary-ink wedding:focus-visible:ring-wedding-primary-strong"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin motion-reduce:animate-none" strokeWidth={1.75} aria-hidden="true" />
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
