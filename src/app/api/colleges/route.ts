import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";

const createCollegeSchema = z.object({
  name: z.string().min(3).max(120),
  shortName: z.string().min(2).max(24),
  city: z.string().min(2).max(60),
  stateCode: z.string().min(2).max(8),
  countryCode: z.string().min(2).max(4).default("IN"),
  parentId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (!q) {
    const res = await dbQuery(
      `SELECT id, slug, name, short_name, aliases, parent_id, city, state_code, country_code, tier, verification_status, mou_status, drop_count
       FROM colleges ORDER BY drop_count DESC, name ASC`,
    );
    return NextResponse.json({ colleges: res.rows });
  }

  // pg_trgm fuzzy similarity + alias match
  const res = await dbQuery(
    `SELECT id, slug, name, short_name, aliases, parent_id, city, state_code, country_code, tier, verification_status, mou_status, drop_count,
            GREATEST(similarity(name, $1), similarity(short_name, $1)) AS sim
     FROM colleges
     WHERE name ILIKE $2
        OR short_name ILIKE $2
        OR aliases::text ILIKE $2
        OR similarity(name, $1) > 0.18
        OR similarity(short_name, $1) > 0.18
     ORDER BY sim DESC, drop_count DESC
     LIMIT 30`,
    [q, `%${q}%`],
  );

  return NextResponse.json({ colleges: res.rows });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => ({}));
  const parsed = createCollegeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid college submission", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { name, shortName, city, stateCode, countryCode, parentId } = parsed.data;
  const slugBase = shortName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const id = `col_${Date.now().toString(36)}`;
  const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

  await dbQuery(
    `INSERT INTO colleges (id, slug, name, short_name, aliases, parent_id, city, state_code, country_code, tier, verification_status, mou_status, drop_count)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,'TIER_0_AUTO','PENDING_REVIEW','CAMPUS_INSPIRED',0)`,
    [
      id,
      slug,
      name.trim(),
      shortName.trim(),
      JSON.stringify([shortName.trim(), name.trim()]),
      parentId || null,
      city.trim(),
      stateCode.toUpperCase(),
      countryCode.toUpperCase(),
    ],
  );

  const created = await dbQuery("SELECT * FROM colleges WHERE id = $1", [id]);
  return NextResponse.json({ college: created.rows[0] }, { status: 201 });
}
