import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const authenticated = verifyAdminRequest(req);
  return NextResponse.json({ authenticated });
}
