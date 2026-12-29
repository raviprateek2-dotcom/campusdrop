import { NextRequest, NextResponse } from "next/server";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { getSessionFromRequest, unauthorizedResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  if (!user) return unauthorizedResponse();

  const isPrivileged = user.role === "ADMIN" || user.role === "CAMPUS_REP" || user.role === "VENDOR";
  const res = isPrivileged
    ? await dbQuery("SELECT id, user_id, college_id, status, currency, grand_total_inr, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 30")
    : await dbQuery(
        "SELECT id, user_id, college_id, status, currency, grand_total_inr, payment_status, created_at FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30",
        [user.id],
      );

  return NextResponse.json({ orders: res.rows });
}
