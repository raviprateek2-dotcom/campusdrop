import { NextRequest, NextResponse } from "next/server";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const sp = req.nextUrl.searchParams;
  const college = sp.get("college")?.trim() || "";
  const garment = sp.get("garment")?.trim() || "";
  const aesthetic = sp.get("aesthetic")?.trim() || "";
  const mou = sp.get("mou")?.trim() || "";
  const includeTakenDown = sp.get("includeTakenDown") === "true";

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!includeTakenDown) {
    conditions.push("g.takedown_active = FALSE");
  }
  if (college) {
    params.push(college);
    conditions.push(`(c.slug = $${params.length} OR c.id = $${params.length} OR c.parent_id = $${params.length})`);
  }
  if (garment) {
    params.push(garment.toUpperCase());
    conditions.push(`g.garment = $${params.length}`);
  }
  if (aesthetic) {
    params.push(aesthetic);
    conditions.push(`g.aesthetic = $${params.length}`);
  }
  if (mou) {
    params.push(mou.toUpperCase());
    conditions.push(`g.mou_badge = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const res = await dbQuery(
    `SELECT g.*, c.name AS college_name, c.short_name AS college_short_name, c.slug AS college_slug
     FROM gallery_items g
     JOIN colleges c ON c.id = g.college_id
     ${where}
     ORDER BY g.created_at DESC`,
    params,
  );

  return NextResponse.json({ items: res.rows });
}
