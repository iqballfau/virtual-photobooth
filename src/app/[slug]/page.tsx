import { getEventBySlug } from "@/lib/driveDb";
import { BoothFlow } from "@/components/BoothFlow";
import { AlertCircle } from "lucide-react";

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (!event) {
    return (
      <main className="min-h-dvh flex items-center justify-center p-6 text-center">
        <div>
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="text-2xl font-bold">Acara tidak ditemukan</h1>
          <p className="mt-2 text-sm opacity-75">Slug: {slug}</p>
        </div>
      </main>
    );
  }

  return <BoothFlow event={event} />;
}
