import type { Metadata } from "next";
import EventPage, { generateMetadata as eventMetadata } from "./[slug]/page";
import { DEFAULT_EVENT_SLUG } from "@/lib/eventInfo";

// Halaman utama trial (/photobooth) langsung menampilkan acara utama, tanpa redirect.
// Wajib dinamis: data acara dibaca dari Drive saat request, bukan saat build.
export const dynamic = "force-dynamic";

const defaultParams = () => Promise.resolve({ slug: DEFAULT_EVENT_SLUG });

export function generateMetadata(): Promise<Metadata> {
  return eventMetadata({ params: defaultParams() });
}

export default function HomePage() {
  return <EventPage params={defaultParams()} />;
}
