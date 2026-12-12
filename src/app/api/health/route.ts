import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/drive";

export async function GET() {
  try {
    const token = await getAccessToken();
    if (!token) {
      return NextResponse.json({ status: "error", message: "Gagal mendapatkan token Drive" }, { status: 500 });
    }
    return NextResponse.json({ status: "ok", message: "Sistem berjalan normal" }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ status: "error", message: "Gagal terhubung ke Google Drive" }, { status: 500 });
  }
}
