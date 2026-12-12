import type { EventRecord } from "@/types/booth";

/**
 * Data acara utama yang di-host di photobooth.iqbalfauzan.my.id.
 * Satu sumber kebenaran untuk copywriting UI, metadata (OpenGraph/WhatsApp),
 * dan redirect halaman root. Data teknis (folder Drive, tema warna, status
 * aktif) tetap dibaca dari `events_db.json` di Google Drive.
 */
export const WEDDING = {
  slug: "iqbal-aprilivia",
  groomFullName: "Iqbal Fauzan",
  brideFullName: "Aprilivia Ipara Suryana",
  coupleShort: "Iqbal & Aprilivia",
  coupleFull: "Iqbal Fauzan & Aprilivia Ipara Suryana",
  dateLabel: "10 Januari 2027",
  akadTime: "08:00 – 10:00 WIB",
  location: "Garut",
  siteUrl: "https://photobooth.iqbalfauzan.my.id",
} as const;

/** Slug yang dibuka saat tamu mengakses "/" (bisa ditimpa lewat env). */
export const DEFAULT_EVENT_SLUG =
  process.env.NEXT_PUBLIC_DEFAULT_EVENT_SLUG?.trim() || WEDDING.slug;

export const SITE_TITLE = `${WEDDING.coupleShort} — Virtual Photobooth (${WEDDING.dateLabel})`;

export const SITE_DESCRIPTION =
  `Intimate wedding ${WEDDING.coupleShort} di ${WEDDING.location}, ${WEDDING.dateLabel} ` +
  `(Akad ${WEDDING.akadTime}). Dari mana pun kamu berada, ikut rayakan dan kirimkan ` +
  `doa lewat foto & pesan suara di Virtual Photobooth ini.`;

export interface EventDisplay {
  coupleName: string;
  dateLabel: string;
  location: string | null;
  akadTime: string | null;
  /** Kalimat sambutan di layar cover */
  intro: string;
  /** Kutipan/doa pendek di bawah foto cover */
  quote: string;
  isWedding: boolean;
}

/**
 * Teks tampilan untuk sebuah acara. Untuk acara Iqbal & Aprilivia dipakai data
 * di atas (agar UI tetap benar walau `events_db.json` belum diperbarui);
 * acara lain tetap memakai data dari Drive.
 */
export function getEventDisplay(event: EventRecord): EventDisplay {
  if (event.slug === WEDDING.slug) {
    return {
      coupleName: WEDDING.coupleShort,
      dateLabel: WEDDING.dateLabel,
      location: WEDDING.location,
      akadTime: WEDDING.akadTime,
      intro:
        "Pernikahan kami digelar secara intimate, hanya bersama keluarga inti. " +
        "Kehadiranmu tetap terasa dekat lewat foto dan pesan suara yang kamu titipkan di sini.",
      quote: "Terima kasih telah menjadi bagian dari perjalanan kami, meski dari kejauhan.",
      isWedding: true,
    };
  }
  return {
    coupleName: event.title.replace(/^Wedding Memories:\s*/i, ""),
    dateLabel: event.eventDate,
    location: null,
    akadTime: null,
    intro: "",
    quote: event.quote,
    isWedding: false,
  };
}
