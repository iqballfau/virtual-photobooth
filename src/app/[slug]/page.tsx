import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventBySlug } from "@/lib/driveDb";
import { BoothFlow } from "@/components/BoothFlow";
import { SITE_DESCRIPTION, SITE_TITLE, WEDDING } from "@/lib/eventInfo";
import { BASE_PATH, withBasePath } from "@/lib/basePath";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  if (slug === WEDDING.slug) {
    return {
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      alternates: { canonical: BASE_PATH },
      openGraph: {
        type: "website",
        locale: "id_ID",
        siteName: "Virtual Photobooth",
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        url: BASE_PATH,
        images: [{ url: `${BASE_PATH}/images/og-aprilivia-iqbal.jpg`, width: 1200, height: 630, alt: SITE_TITLE }],
      },
    };
  }

  // Acara lain: judul dari Drive; bila gagal dibaca, pakai metadata default dari layout.
  const event = await getEventBySlug(slug).catch(() => null);
  if (!event) return {};
  const title = `${event.title.replace(/^Wedding Memories:\s*/i, "")} — Virtual Photobooth`;
  return { title, openGraph: { title, url: withBasePath(`/${event.slug}`) } };
}

export default async function EventPage({ params }: PageProps) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (!event) notFound();

  return <BoothFlow event={event} />;
}
