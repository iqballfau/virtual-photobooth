import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, createSessionToken, getTtlSeconds } from "@/lib/auth";

const rateLimitMap = new Map<string, number[]>();
const MAX_FAIL = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 mins

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const hits = (rateLimitMap.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_FAIL) return false;
  return true;
}

function addLoginFailure(ip: string) {
  const now = Date.now();
  const hits = (rateLimitMap.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  rateLimitMap.set(ip, hits);
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    
    if (!checkLoginRateLimit(ip)) {
      return new NextResponse(
        JSON.stringify({ error: "Terlalu banyak percobaan gagal. Silakan coba 15 menit lagi." }),
        { status: 429, headers: { "Content-Type": "application/json", "Retry-After": "900" } }
      );
    }

    const body = (await req.json()) as { pin?: string };
    const pin = String(body.pin ?? "").trim();
    const correctPin = process.env.ADMIN_PIN?.trim() || "";

    if (!correctPin) {
      return NextResponse.json(
        { error: "ADMIN_PIN belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    const pinHash = crypto.createHash("sha256").update(pin).digest();
    const correctHash = crypto.createHash("sha256").update(correctPin).digest();

    if (pinHash.length !== correctHash.length || !crypto.timingSafeEqual(pinHash, correctHash)) {
      addLoginFailure(ip);
      await new Promise(r => setTimeout(r, 400));
      return NextResponse.json(
        { error: "PIN admin salah. Silakan coba lagi." },
        { status: 401 }
      );
    }

    if (process.env.NODE_ENV === "production" && (correctPin === "123456" || correctPin.length < 6)) {
      console.warn("CRITICAL: ADMIN_PIN uses default/weak value. Admin login blocked.");
      return NextResponse.json(
        { error: "PIN default tidak diizinkan, ganti ADMIN_PIN di .env." },
        { status: 403 }
      );
    }

    // Sukses, hapus rate limit untuk IP ini
    rateLimitMap.delete(ip);

    const token = createSessionToken();
    const res = NextResponse.json({ ok: true, message: "Login berhasil." });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: getTtlSeconds(),
    });

    return res;
  } catch (err) {
    console.error("[POST /api/admin/login]", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat memproses login." }, { status: 500 });
  }
}
