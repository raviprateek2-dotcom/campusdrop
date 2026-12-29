import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, generateCsrfToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = getSessionFromRequest(req);
  const csrfToken = generateCsrfToken(user?.id ?? "anon");
  return NextResponse.json({ user, csrfToken });
}
