import type { EventDisplay } from "@/lib/eventInfo";
import { BotanicalDivider } from "./WeddingOrnaments";

/** Nama panggilan dengan "&" berwarna emas gelap (tetap terbaca, kontras >= 4,5:1). */
function CoupleScriptName({ name }: { name: string }) {
  const idx = name.indexOf("&");
  if (idx === -1) return <>{name}</>;
  return (
    <>
      {name.slice(0, idx).trim()}
      <span className="px-1.5 text-wedding-gold-deep">&amp;</span>
      {name.slice(idx + 1).trim()}
    </>
  );
}

/**
 * Susunan teks undangan (tema stationery-gold), semua dari data event:
 * label, divider, nama panggilan (script), nama lengkap, tanggal • lokasi, jadwal, sambutan.
 */
export function InvitationDetails({ display, showWelcome = true }: { display: EventDisplay; showWelcome?: boolean }) {
  const dateParts = [display.dateLabel, display.location].filter(Boolean);
  return (
    <div className="text-center text-wedding-ink">
      {display.eventLabel && (
        <p className="font-wedding-serif text-[11px] font-semibold uppercase tracking-[0.32em] text-wedding-gold-deep">
          {display.eventLabel}
        </p>
      )}
      <BotanicalDivider width={172} className="mt-2.5" />
      <h1 className="mt-3 font-script text-[42px] font-normal leading-[1.1] text-wedding-maroon">
        <CoupleScriptName name={display.coupleName} />
      </h1>
      {display.coupleFullNames && (
        <p className="mt-2 font-wedding-serif text-[17px] font-semibold leading-snug">{display.coupleFullNames}</p>
      )}
      {dateParts.length > 0 && (
        // Tiap bagian tidak terpotong; bila sempit, lokasi turun ke baris baru tanpa pemisah menggantung.
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 font-wedding-serif text-[12.5px] font-semibold uppercase tracking-[0.1em] text-wedding-maroon">
          {dateParts.map((part, i) => (
            <span key={part} className="inline-flex items-center gap-x-2 whitespace-nowrap">
              {i > 0 && (
                <span aria-hidden="true" className="text-wedding-gold-deep">
                  •
                </span>
              )}
              {part}
            </span>
          ))}
        </p>
      )}
      {display.schedule && <p className="mt-1 text-[13px] text-wedding-ink/80">{display.schedule}</p>}
      {showWelcome && display.intro && (
        <p className="mx-auto mt-3 max-w-[30ch] text-[13px] leading-relaxed text-wedding-ink/80">{display.intro}</p>
      )}
    </div>
  );
}
