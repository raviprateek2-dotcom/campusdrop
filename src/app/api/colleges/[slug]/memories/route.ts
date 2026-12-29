import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { checkRateLimit } from "@/lib/rate-limit";
import { moderateUgcText } from "@/lib/moderation";

const postMemorySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE"),
    authorName: z.string().min(2).max(60),
    batchYear: z.string().min(2).max(10),
    era: z.enum(["Orientation", "Mid-Sems", "Fest", "Convocation"]),
    body: z.string().min(6).max(400),
  }),
  z.object({
    action: z.literal("REPORT"),
    memoryId: z.string().min(1),
  }),
]);

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  await ensureSeeded();
  const { slug } = await context.params;
  const res = await dbQuery(
    `SELECT m.* FROM college_memories m
     JOIN colleges c ON c.id = m.college_id
     WHERE (c.slug = $1 OR c.id = $1) AND m.moderation_status = 'APPROVED'
     ORDER BY m.created_at DESC LIMIT 30`,
    [slug],
  );
  return NextResponse.json({ memories: res.rows });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  await ensureSeeded();
  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  const rl = checkRateLimit(`memory:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Retry in ${rl.retryAfterSec}s.` },
      { status: 429 },
    );
  }

  const { slug } = await context.params;
  const colRes = await dbQuery<{ id: string }>(
    "SELECT id FROM colleges WHERE slug = $1 OR id = $1 LIMIT 1",
    [slug],
  );
  const college = colRes.rows[0];
  if (!college) {
    return NextResponse.json({ error: "College not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = postMemorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid memory payload" }, { status: 400 });
  }

  if (parsed.data.action === "REPORT") {
    await dbQuery(
      `UPDATE college_memories
       SET report_count = report_count + 1,
           moderation_status = CASE WHEN report_count + 1 >= 3 THEN 'FLAGGED' ELSE moderation_status END
       WHERE id = $1`,
      [parsed.data.memoryId],
    );
    return NextResponse.json({ ok: true, reported: true });
  }

  const mod = moderateUgcText(parsed.data.body);
  if (!mod.allowed) {
    return NextResponse.json({ error: mod.reason ?? "Content rejected" }, { status: 422 });
  }

  const id = `mem_${crypto.randomUUID().slice(0, 10)}`;
  await dbQuery(
    `INSERT INTO college_memories (id, college_id, author_name, batch_year, era, body, moderation_status)
     VALUES ($1, $2, $3, $4, $5, $6, 'APPROVED')`,
    [
      id,
      college.id,
      parsed.data.authorName.trim(),
      parsed.data.batchYear.trim(),
      parsed.data.era,
      mod.sanitizedText,
    ],
  );

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
