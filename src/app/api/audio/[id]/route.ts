import { NextRequest, NextResponse } from "next/server";
import { fetchDriveFileStream } from "@/lib/drive";
import { checkFileOwnership } from "@/lib/driveDb";
import { verifyAdminRequest } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id || !/^[A-Za-z0-9_-]{10,80}$/.test(id)) {
      return NextResponse.json({ error: "ID audio tidak valid." }, { status: 400 });
    }

    const eParam = req.nextUrl.searchParams.get("e");
    const slugHint = eParam && /^[a-z0-9-]{1,64}$/.test(eParam) ? eParam : undefined;
    const isAdmin = verifyAdminRequest(req);
    const { allowed, isApproved, mimeType } = await checkFileOwnership(id, isAdmin, slugHint);
    
    if (!allowed) {
      return NextResponse.json({ error: "Akses ditolak atau audio tidak ditemukan." }, { status: 404 });
    }

    const rangeHeader = req.headers.get("Range");
    const fetchOptions = rangeHeader ? { headers: { Range: rangeHeader } } : {};
    const driveRes = await fetchDriveFileStream(id, fetchOptions);

    if (!driveRes.ok || !driveRes.body) {
      await driveRes.body?.cancel();
      return NextResponse.json({ error: "Audio tidak ditemukan di Google Drive." }, { status: 404 });
    }

    const isPrivate = isAdmin || !isApproved;

    const headers = new Headers();
    headers.set("Content-Type", mimeType || driveRes.headers.get("content-type") || "audio/wav");
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", isPrivate ? "private, no-store" : "public, max-age=3600, s-maxage=600");

    const contentLength = driveRes.headers.get("content-length");
    if (contentLength) headers.set("Content-Length", contentLength);

    if (driveRes.status === 206) {
      const contentRange = driveRes.headers.get("content-range");
      if (contentRange) headers.set("Content-Range", contentRange);
    }

    return new NextResponse(driveRes.body, {
      status: driveRes.status === 206 ? 206 : 200,
      headers,
    });
  } catch (err) {
    console.error("[GET /api/audio/[id]]", err);
    return NextResponse.json({ error: "Gagal memutar audio." }, { status: 500 });
  }
}