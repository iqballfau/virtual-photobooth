import { NextRequest, NextResponse } from "next/server";
import { getEventBySlug, getMemories } from "@/lib/driveDb";
import type { GalleryResponse } from "@/types/booth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug")?.trim() ?? "";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 12)));

    if (!slug) {
      return NextResponse.json({ error: "Parameter slug wajib diisi." }, { status: 400 });
    }

    const event = await getEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Acara tidak ditemukan." }, { status: 404 });
    }

    const all = (await getMemories(event)).filter((m) => m.isApproved);
    const start = (page - 1) * limit;
    const items = all.slice(start, start + limit);

    const payload: GalleryResponse = {
      items,
      page,
      limit,
      hasMore: start + limit < all.length,
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error("[GET /api/gallery]", err);
    return NextResponse.json({ error: "Gagal memuat galeri." }, { status: 500 });
  }
}