import { getEventBySlug } from "@/lib/driveDb";
import { BoothFlow } from "@/components/BoothFlow";

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (!event) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 text-center">
        <div>
          <h1 className="text-2xl font-bold">Acara tidak ditemukan</h1>
          <p className="mt-2 text-sm opacity-75">Slug: {slug}</p>
        </div>
      </main>
    );
  }

  return <BoothFlow event={event} />;
}