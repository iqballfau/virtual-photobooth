import type { EventRecord } from "@/types/booth";

/**
 * Teks khusus acara dibaca dari data event (`events_db.json`). Objek fallback di
 * bawah HANYA dipakai bila field opsional belum diisi di Drive, agar acara utama
 * tetap tampil lengkap sebelum data Drive diperbarui. Contoh data lengkap:
 * docs/EVENT_APRILIVIA_IQBAL.trial.json
 */
type EventTextFields = Pick<
  EventRecord,
  "coupleShortName" | "coupleFullNames" | "eventLabel" | "location" | "schedule" | "welcomeMessage"
> & { eventDate: string };

const EVENT_TEXT_FALLBACKS: Record<string, EventTextFields> = {
  "aprilivia-iqbal": {
    coupleShortName: "Aprilivia & Iqbal",
    coupleFullNames: "Aprilivia Ipara Suryana & Iqbal Fauzan",
    eventLabel: "PERNIKAHAN INTIMATE",
    eventDate: "MINGGU, 10 JANUARI 2027",
    location: "GARUT",
    schedule: "Akad Nikah: 08.00 - 10.00 WIB",
    welcomeMessage:
      "Pernikahan kami digelar secara intimate, hanya bersama keluarga inti. " +
      "Kehadiranmu tetap terasa dekat lewat foto dan pesan suara yang kamu titipkan di sini.",
  },
};

/** Acara utama situs trial: dibuka di /photobooth; dipakai juga untuk metadata global dan halaman error. */
export const WEDDING = {
  slug: "aprilivia-iqbal",
  coupleShort: "Aprilivia & Iqbal",
  dateLabel: "10 Januari 2027",
  location: "Garut",
  akadTime: "08.00 - 10.00 WIB",
  /** Origin situs trial (tanpa base path; base path ada di src/lib/basePath.ts). */
  siteUrl: "https://aprilivia.iqbalfauzan.my.id",
} as const;

/** Slug acara yang ditampilkan di halaman utama /photobooth (bisa ditimpa lewat env). */
export const DEFAULT_EVENT_SLUG =
  process.env.NEXT_PUBLIC_DEFAULT_EVENT_SLUG?.trim() || WEDDING.slug;

export const SITE_TITLE = `${WEDDING.coupleShort} — Virtual Photobooth (${WEDDING.dateLabel})`;

export const SITE_DESCRIPTION =
  `Intimate wedding ${WEDDING.coupleShort} di ${WEDDING.location}, ${WEDDING.dateLabel} ` +
  `(Akad ${WEDDING.akadTime}). Dari mana pun kamu berada, ikut rayakan dan kirimkan ` +
  `doa lewat foto & pesan suara di Virtual Photobooth ini.`;

export interface EventDisplay {
  coupleName: string;
  coupleFullNames: string | null;
  eventLabel: string | null;
  dateLabel: string;
  location: string | null;
  schedule: string | null;
  /** Kalimat sambutan di layar cover */
  intro: string;
  /** Kutipan/doa pendek */
  quote: string;
  /** True bila acara punya teks personal (label acara) -> copywriting intimate dipakai */
  personalized: boolean;
}

const clean = (v: string | undefined | null): string | null => {
  const t = v?.trim();
  return t ? t : null;
};

/** Gabungan data event (prioritas) + fallback per slug + turunan dari field wajib. */
export function getEventDisplay(event: EventRecord): EventDisplay {
  const fb = EVENT_TEXT_FALLBACKS[event.slug];
  const eventLabel = clean(event.eventLabel) ?? clean(fb?.eventLabel);
  return {
    coupleName:
      clean(event.coupleShortName) ??
      clean(fb?.coupleShortName) ??
      event.title.replace(/^Wedding Memories:\s*/i, ""),
    coupleFullNames: clean(event.coupleFullNames) ?? clean(fb?.coupleFullNames),
    eventLabel,
    dateLabel: clean(event.eventDate) ?? fb?.eventDate ?? "",
    location: clean(event.location) ?? clean(fb?.location),
    schedule: clean(event.schedule) ?? clean(fb?.schedule),
    intro: clean(event.welcomeMessage) ?? clean(fb?.welcomeMessage) ?? "",
    quote: event.quote,
    personalized: eventLabel !== null,
  };
}
