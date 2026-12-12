import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { publicError } from "@/lib/publicError";
import { deleteDriveFile } from "@/lib/drive";
import { deleteThumbCache } from "@/lib/imageThumb";
import {
  deleteMemory,
  getEventBySlug,
  getEvents,
  getMemories,
  updateMemoryApproval,
} from "@/lib/driveDb";

export async function GET(req: NextRequest) {
  // Detail error hanya boleh dilihat admin yang sudah terautentikasi
  let isAdmin = false;
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json(
        { error: "Akses ditolak. Sesi admin tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    isAdmin = true;
    const events = await getEvents();
    if (!events.length) {
      return NextResponse.json({ events: [], selectedEvent: null, memories: [] });
    }

    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug")?.trim() || events[0].slug;

    const selectedEvent = events.find((e) => e.slug === slug) ?? events[0];
    const memories = await getMemories(selectedEvent);

    return NextResponse.json({
      events,
      selectedSlug: selectedEvent.slug,
      selectedEvent,
      memories,
    });
  } catch (err) {
    console.error("[GET /api/admin/moderate]", err);
    const message = isAdmin && err instanceof Error ? err.message : publicError(err).message;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  let isAdmin = false;
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json(
        { error: "Akses ditolak. Sesi admin tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    isAdmin = true;
    const body = (await req.json()) as {
      action?: "hide" | "unhide" | "delete";
      eventSlug?: string;
      memoryId?: string;
    };

    const action = body.action;
    const eventSlug = body.eventSlug?.trim();
    const memoryId = body.memoryId?.trim();

    if (!action || !["hide", "unhide", "delete"].includes(action)) {
      return NextResponse.json(
        { error: "Aksi tidak valid. Pilihan aksi: 'hide', 'unhide', 'delete'." },
        { status: 400 }
      );
    }

    if (!eventSlug || !memoryId) {
      return NextResponse.json(
        { error: "Parameter eventSlug dan memoryId wajib diisi." },
        { status: 400 }
      );
    }

    const event = await getEventBySlug(eventSlug);
    if (!event) {
      return NextResponse.json({ error: `Acara "${eventSlug}" tidak ditemukan.` }, { status: 404 });
    }

    if (action === "hide") {
      const updated = await updateMemoryApproval(event, memoryId, false);
      if (!updated) {
        return NextResponse.json({ error: "Kenangan tidak ditemukan di database." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, action: "hide", memory: updated });
    }

    if (action === "unhide") {
      const updated = await updateMemoryApproval(event, memoryId, true);
      if (!updated) {
        return NextResponse.json({ error: "Kenangan tidak ditemukan di database." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, action: "unhide", memory: updated });
    }

    if (action === "delete") {
      const allMems = await getMemories(event);
      const toDelete = allMems.find(m => m.id === memoryId);
      
      const deleted = await deleteMemory(event, memoryId);
      if (!deleted || !toDelete) {
        return NextResponse.json({ error: "Kenangan tidak ditemukan untuk dihapus." }, { status: 404 });
      }
      
      let filesDeleted = false;
      if (toDelete.photoDriveId) {
        await deleteThumbCache(toDelete.photoDriveId);
        const pd = await deleteDriveFile(toDelete.photoDriveId);
        if (pd) filesDeleted = true;
      }
      if (toDelete.audioDriveId) {
        await deleteDriveFile(toDelete.audioDriveId);
      }
      
      return NextResponse.json({ ok: true, action: "delete", memoryId, filesDeleted });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/admin/moderate]", err);
    const message = isAdmin && err instanceof Error ? err.message : publicError(err).message;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
