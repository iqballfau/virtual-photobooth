import crypto from "node:crypto";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "pb_admin_session";

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET belum dikonfigurasi atau kurang dari 32 karakter.");
  }
  return secret;
}

export function getTtlSeconds(): number {
  const hours = Number(process.env.ADMIN_SESSION_TTL_HOURS ?? 12);
  return Math.max(1, hours) * 3600;
}

/** Buat token sesi admin bertanda tangan HMAC: `<expiresAt>.<signature>` */
export function createSessionToken(): string {
  const exp = Date.now() + getTtlSeconds() * 1000;
  const data = String(exp);
  const hmac = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${hmac}`;
}

/** Verifikasi validitas dan masa kedaluwarsa token sesi */
export function verifySessionToken(token: string | null | undefined): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [data, signature] = parts;
  const exp = Number(data);
  if (Number.isNaN(exp) || Date.now() > exp) return false;

  const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  const signatureBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  
  if (signatureBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(signatureBuf, expectedBuf);
}

/** Verifikasi sesi admin dari NextRequest (Cookie atau Authorization header) */
export function verifyAdminRequest(req: NextRequest | Request): boolean {
  // 1. Cek dari Cookie
  if ("cookies" in req && typeof req.cookies?.get === "function") {
    const cookie = req.cookies.get(ADMIN_COOKIE_NAME);
    if (cookie?.value && verifySessionToken(cookie.value)) return true;
  }

  // 2. Fallback cek Header Cookie manual
  const cookieHeader = req.headers.get("cookie");
  if (cookieHeader) {
    const cookies = Object.fromEntries(
      cookieHeader.split(";").map((c) => {
        const [k, ...v] = c.trim().split("=");
        return [k, v.join("=")];
      })
    );
    if (verifySessionToken(cookies[ADMIN_COOKIE_NAME])) return true;
  }

  // 3. Fallback Authorization: Bearer <token>
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    if (verifySessionToken(bearerToken)) return true;
  }

  return false;
}
