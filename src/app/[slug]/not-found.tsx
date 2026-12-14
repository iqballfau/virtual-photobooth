import Link from "next/link";
import { HeartHandshake, ArrowRight } from "lucide-react";
import { WEDDING } from "@/lib/eventInfo";
import { BotanicalBackdrop, StationeryCard } from "@/components/ui/WeddingOrnaments";

export default function NotFound() {
  return (
    <div data-theme="stationery-gold" className="min-h-dvh flex items-center justify-center p-5 text-center">
      <BotanicalBackdrop />
      <StationeryCard className="w-full max-w-sm">
        <HeartHandshake className="w-10 h-10 mx-auto mb-3 text-wedding-earth" strokeWidth={1.5} aria-hidden="true" />
        <h1 className="text-2xl font-serif font-bold text-wedding-primary-ink">Halaman Tidak Ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-wedding-text/80">
          Sepertinya tautan ini keliru atau sudah tidak berlaku. Photobooth pernikahan{" "}
          {WEDDING.coupleShort} ({WEDDING.location}, {WEDDING.dateLabel}) masih menunggu doa dan
          kenanganmu.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full border border-wedding-accent/70 bg-wedding-primary-strong text-wedding-on-primary text-sm font-semibold uppercase tracking-wider transition active:scale-95 hover:bg-wedding-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-primary-strong focus-visible:ring-offset-2 focus-visible:ring-offset-wedding-surface"
        >
          Buka Photobooth
          <ArrowRight className="w-4 h-4 ml-2" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </StationeryCard>
    </div>
  );
}
