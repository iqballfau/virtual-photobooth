import { NextRequest, NextResponse } from "next/server";
import { fetchDriveFileStream } from "@/lib/drive";
import { readThumbFromCache, resizeBufferDirectly, writeThumbToCache } from "@/lib/imageThumb";
import { checkFileOwnership } from "@/lib/driveDb";
import { verifyAdminRequest } from "@/lib/auth";
import crypto from "node:crypto";

const THUMB_WIDTHS = new Set(["400", "800", "1600"]);
const PUBLIC_CACHE_CONTROL = "public, max-age=3600, s-maxage=600";

/** ETag lemah dari ID file Drive (ID unik per file) + varian ukuran. */
function buildEtag(id: string, width: number | null): string {
  const raw = `${id}-${width ?? "original"}`;
  return `W/"${crypto.createHash("md5").update(raw).digest("hex")}"`;
}

function etagMatches(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  const strip = (v: string) => v.trim().replace(/^W\//, "");
  if (ifNoneMatch.trim() === "*") return true;
  return ifNoneMatch.split(",").some((v) => strip(v) === strip(etag));
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id || !/^[A-Za-z0-9_-]{10,80}$/.test(id)) {
      return NextResponse.json({ error: "ID foto tidak valid." }, { status: 400 });
    }

    const searchParams = req.nextUrl.searchParams;
    const widthParam = searchParams.get("w");
    const width = widthParam && THUMB_WIDTHS.has(widthParam) ? parseInt(widthParam, 10) : null;
    const eParam = searchParams.get("e");
    const slugHint = eParam && /^[a-z0-9-]{1,64}$/.test(eParam) ? eParam : undefined;
    const isAdmin = verifyAdminRequest(req);

    // (1) Validasi kepemilikan (memakai index memori; tidak menyentuh Drive bila cache segar)
    const { allowed, isApproved } = await checkFileOwnership(id, isAdmin, slugHint);
    if (!allowed) {
      return NextResponse.json({ error: "Akses ditolak atau foto tidak ditemukan." }, { status: 404 });
    }

    // Admin / item hidden -> WAJIB private, no-store, tanpa ETag dan tanpa cache disk bersama
    const isPrivate = isAdmin || !isApproved;

    if (isPrivate) {
      const driveRes = await fetchDriveFileStream(id);
      if (!driveRes.ok || !driveRes.body) {
        await driveRes.body?.cancel();
        return NextResponse.json({ error: "Foto tidak ditemukan di Google Drive." }, { status: 404 });
      }

      let bodyData: BodyInit = driveRes.body;
      let contentType = driveRes.headers.get("content-type") ?? "image/jpeg";
      if (width) {
        const buf = await resizeBufferDirectly(Buffer.from(await driveRes.arrayBuffer()), width);
        bodyData = new Uint8Array(buf) as BodyInit;
        contentType = "image/jpeg";
      }
      return new NextResponse(bodyData, {
        status: 200,
        headers: { "Content-Type": contentType, "Cache-Control": "private, no-store" },
      });
    }

    // ---- Respons publik ----
    const etag = buildEtag(id, width);

    // (2) If-None-Match cocok -> 304 tanpa menyentuh Drive
    if (etagMatches(req.headers.get("if-none-match"), etag)) {
      return new NextResponse(null, {
        status: 304,
        headers: { "Cache-Control": PUBLIC_CACHE_CONTROL, ETag: etag },
      });
    }

    // (3) Thumbnail: cek cache disk dulu
    if (width) {
      const cached = await readThumbFromCache(id, width);
      if (cached) {
        return new NextResponse(new Uint8Array(cached) as BodyInit, {
          status: 200,
          headers: { "Content-Type": "image/jpeg", "Cache-Control": PUBLIC_CACHE_CONTROL, ETag: etag },
        });
      }
    }

    // (4) Hanya saat miss (atau ukuran asli) baru panggil Drive
    const driveRes = await fetchDriveFileStream(id);
    if (!driveRes.ok || !driveRes.body) {
      await driveRes.body?.cancel();
      return NextResponse.json({ error: "Foto tidak ditemukan di Google Drive." }, { status: 404 });
    }

    if (width) {
      const resized = await resizeBufferDirectly(Buffer.from(await driveRes.arrayBuffer()), width);
      writeThumbToCache(id, width, resized);
      return new NextResponse(new Uint8Array(resized) as BodyInit, {
        status: 200,
        headers: { "Content-Type": "image/jpeg", "Cache-Control": PUBLIC_CACHE_CONTROL, ETag: etag },
      });
    }

    return new NextResponse(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": driveRes.headers.get("content-type") ?? "image/jpeg",
        "Cache-Control": PUBLIC_CACHE_CONTROL,
        ETag: etag,
      },
    });
  } catch (err) {
    console.error("[GET /api/photo/[id]]", err);
    return NextResponse.json({ error: "Gagal memuat foto." }, { status: 500 });
  }
}
