import type { GuestDraft } from "@/types/booth";

/* =====================================================================
 * draftStore.ts — penyimpan sesi tamu di memori modul (bukan localStorage).
 * Blob foto/audio terlalu besar untuk localStorage dan tak perlu bertahan
 * setelah tab ditutup. Karena hidup di level modul, data tetap ada walau
 * komponen step di-unmount/remount, sehingga gagal upload → "Coba Kirim
 * Ulang" tanpa mengulang foto/rekaman.
 * ===================================================================== */

type Listener = () => void;

const emptyDraft = (eventSlug: string): GuestDraft => ({
  eventSlug,
  guestName: "",
  frameId: "",
  photos: [],
  audio: null,
  merged: null,
});

let draft: GuestDraft = emptyDraft("");
const listeners = new Set<Listener>();

export const draftStore = {
  /** Snapshot stabil — kompatibel dengan useSyncExternalStore */
  get(): GuestDraft {
    return draft;
  },
  init(eventSlug: string) {
    if (draft.eventSlug !== eventSlug) {
      draft = emptyDraft(eventSlug);
      listeners.forEach((l) => l());
    }
  },
  update(patch: Partial<GuestDraft>) {
    draft = { ...draft, ...patch };
    listeners.forEach((l) => l());
  },
  /** Panggil HANYA setelah upload sukses atau tamu memulai sesi baru. */
  reset() {
    draft = emptyDraft(draft.eventSlug);
    listeners.forEach((l) => l());
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
