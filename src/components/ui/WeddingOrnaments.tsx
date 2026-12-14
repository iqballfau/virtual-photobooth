import type { ElementType, ReactNode } from "react";

/*
 * Ornamen tema "stationery-gold". Semua SVG inline ringan, dekoratif
 * (aria-hidden), warna lewat currentColor + token Tailwind wedding-*,
 * garis 1 px dengan vector-effect="non-scaling-stroke" agar tetap tajam di retina.
 */

const NS = "non-scaling-stroke" as const;

/* ------------------------------------------------------------------ */
/* StationeryCard                                                      */
/* ------------------------------------------------------------------ */

type CardVariant = "light" | "dark";

const CARD_STYLES: Record<CardVariant, { surface: string; outer: string; inner: string; mask: string }> = {
  light: {
    surface: "bg-wedding-ivory text-wedding-brown",
    outer: "border-wedding-sage text-wedding-sage",
    inner: "border-wedding-taupe text-wedding-taupe",
    mask: "text-wedding-ivory",
  },
  dark: {
    surface: "bg-wedding-olive text-wedding-on-dark",
    outer: "border-wedding-blush/80 text-wedding-blush/80",
    inner: "border-wedding-sage/60 text-wedding-sage/60",
    mask: "text-wedding-olive",
  },
};

/**
 * Sudut klasik (notched): menutup pertemuan garis border dengan warna permukaan,
 * lalu menggambar lekuk cekung (garis luar, inset 6 px) dan sudut membulat
 * (garis dalam, inset 12 px). Diputar untuk keempat sudut.
 */
function CardCorner({ variant, className }: { variant: CardVariant; className: string }) {
  const s = CARD_STYLES[variant];
  return (
    <svg
      viewBox="0 0 24 24"
      className={`pointer-events-none absolute h-6 w-6 ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="0" y="0" width="19" height="19" fill="currentColor" className={s.mask} />
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect={NS}>
        <path d="M19 6.5H12.5A6 6 0 0 1 6.5 12.5V19" className={s.outer} vectorEffect={NS} />
        <path d="M19 12.5H15.5A3 3 0 0 0 12.5 15.5V19" className={s.inner} vectorEffect={NS} />
        <path d="M8.3 7.1l1.2 1.2-1.2 1.2-1.2-1.2z" className={s.inner} fill="currentColor" vectorEffect={NS} />
      </g>
    </svg>
  );
}

interface StationeryCardProps {
  variant?: CardVariant;
  className?: string;
  children: ReactNode;
  as?: ElementType;
  [key: string]: unknown;
}

/** Kartu undangan cetak: double-line border tipis dengan sudut klasik. */
export function StationeryCard({
  variant = "light",
  className = "",
  children,
  as: Tag = "div",
  ...rest
}: StationeryCardProps) {
  const s = CARD_STYLES[variant];
  return (
    <Tag
      className={`relative ${s.surface} shadow-[0_1px_2px_rgba(107,79,59,0.08),0_8px_24px_rgba(107,79,59,0.10)] ${className}`}
      {...rest}
    >
      <span aria-hidden="true" className={`pointer-events-none absolute inset-[6px] border ${s.outer}`} />
      <span aria-hidden="true" className={`pointer-events-none absolute inset-[12px] border ${s.inner}`} />
      <CardCorner variant={variant} className="left-0 top-0" />
      <CardCorner variant={variant} className="right-0 top-0 rotate-90" />
      <CardCorner variant={variant} className="bottom-0 right-0 rotate-180" />
      <CardCorner variant={variant} className="bottom-0 left-0 -rotate-90" />
      {/* Padding > area ornamen (19 px) agar konten tidak pernah tertutup. */}
      <div className="relative px-6 py-7 sm:px-8 sm:py-9">{children}</div>
    </Tag>
  );
}

/* ------------------------------------------------------------------ */
/* BotanicalDivider                                                    */
/* ------------------------------------------------------------------ */

// Satu ranting (sisi kiri); sisi kanan memakai path yang sama dicerminkan.
const BRANCH =
  "M6 10H86M20 10Q24 4 31 4Q28 9 20 10M34 10Q38 16 45 16Q42 11 34 10" +
  "M48 10Q52 4 59 4Q56 9 48 10M62 10Q66 16 73 16Q70 11 62 10";

/** Pemisah horizontal simetris: ranting daun line-art dengan belah ketupat di tengah. */
export function BotanicalDivider({ width = 188, className = "" }: { width?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 200 20"
      width={width}
      height={(width * 20) / 200}
      className={`mx-auto block text-wedding-taupe ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" vectorEffect={NS}>
        <path d={BRANCH} vectorEffect={NS} />
        <path d={BRANCH} transform="matrix(-1 0 0 1 200 0)" vectorEffect={NS} />
        <path d="M100 4.5L105.5 10L100 15.5L94.5 10Z" vectorEffect={NS} />
      </g>
      <circle cx="100" cy="10" r="1.6" fill="currentColor" />
      <circle cx="90" cy="10" r="1" fill="currentColor" />
      <circle cx="110" cy="10" r="1" fill="currentColor" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* BotanicalBackdrop                                                   */
/* ------------------------------------------------------------------ */

// Siluet ranting sudut (line-art); dipakai di kiri atas dan kanan bawah (diputar).
const CORNER_SPRIG =
  "M2 2C40 30 70 70 92 118" +
  "M14 11Q12 28 2 38Q20 34 26 20M30 24Q44 22 52 8Q36 10 30 24" +
  "M42 40Q38 58 26 66Q46 62 52 46M56 56Q72 56 82 40Q64 42 56 56" +
  "M66 76Q62 94 50 102Q70 98 76 82M80 92Q96 94 108 80Q90 80 80 92";

function BackdropSprig({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`absolute h-40 w-40 text-wedding-eucalyptus opacity-[0.12] sm:h-56 sm:w-56 ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <path d={CORNER_SPRIG} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" vectorEffect={NS} />
    </svg>
  );
}

/**
 * Latar putih lembut untuk alur tamu. Murah dirender: hanya gradien CSS tipis
 * (tanpa filter SVG, tanpa background-attachment: fixed, tanpa blur/animasi).
 * `contain: strict` + layer sendiri agar tidak memicu repaint saat scroll.
 */
export function BotanicalBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-wedding-ivory [contain:strict] [transform:translateZ(0)]"
      style={{
        backgroundImage:
          "radial-gradient(120% 80% at 50% 0%, rgba(246,243,237,0.9), rgba(246,243,237,0) 60%)," +
          "radial-gradient(90% 60% at 50% 100%, rgba(231,225,214,0.85), rgba(231,225,214,0) 70%)," +
          "radial-gradient(70% 45% at 0% 100%, rgba(168,181,154,0.18), rgba(168,181,154,0) 70%)," +
          "radial-gradient(60% 40% at 100% 0%, rgba(242,199,196,0.18), rgba(242,199,196,0) 70%)," +
          "repeating-linear-gradient(0deg, rgba(107,79,59,0.012) 0 1px, transparent 1px 3px)",
      }}
    >
      <BackdropSprig className="-left-2 -top-2" />
      <BackdropSprig className="-bottom-2 -right-2 rotate-180" />
    </div>
  );
}
