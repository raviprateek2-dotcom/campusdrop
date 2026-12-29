import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbQuery, dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { getSessionFromRequest, requireRole } from "@/lib/auth";

const takedownSchema = z.object({
  targetType: z.enum(["DROP", "GALLERY_ITEM"]),
  targetId: z.string().min(1),
  action: z.enum(["TAKEDOWN", "RESTORE"]),
  reason: z.string().min(5).max(300),
});

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  const auth = requireRole(user, ["ADMIN"]);
  if (!auth.ok) return auth.response;

  const logs = await dbQuery("SELECT * FROM takedown_audit_log ORDER BY created_at DESC LIMIT 50");
  return NextResponse.json({ logs: logs.rows });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  const auth = requireRole(user, ["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = takedownSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid takedown payload" }, { status: 400 });
  }

  const { targetType, targetId, action, reason } = parsed.data;
  const active = action === "TAKEDOWN";

  await dbTransaction(async (tx) => {
    if (targetType === "DROP") {
      await tx.query("UPDATE drops SET takedown_active = $1 WHERE id = $2 OR slug = $2", [
        active,
        targetId,
      ]);
    } else {
      await tx.query("UPDATE gallery_items SET takedown_active = $1 WHERE id = $2 OR slug = $2", [
        active,
        targetId,
      ]);
    }

    await tx.query(
      `INSERT INTO takedown_audit_log (id, target_type, target_id, actor_user_id, reason, action)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [`tkd_${crypto.randomUUID().slice(0, 10)}`, targetType, targetId, auth.user.id, reason, action],
    );
  });

  return NextResponse.json({ ok: true, targetType, targetId, action });
}
