import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbQuery, dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { getSessionFromRequest, unauthorizedResponse } from "@/lib/auth";

const dpdpSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("RECORD_CONSENT"),
    purpose: z.enum(["DROP_ALERTS", "GALLERY_ATTRIBUTION", "ANALYTICS"]),
    granted: z.boolean(),
  }),
  z.object({
    action: z.literal("DELETE_ACCOUNT_DATA"),
  }),
]);

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  if (!user) return unauthorizedResponse();

  const consents = await dbQuery("SELECT * FROM consent_logs WHERE user_id = $1 ORDER BY created_at DESC", [
    user.id,
  ]);
  const orders = await dbQuery("SELECT id, status, grand_total_inr, created_at FROM orders WHERE user_id = $1", [
    user.id,
  ]);

  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    policyVersion: "2026.1",
    auditRetentionDays: 365,
    grievanceOfficer: {
      name: "CampusDrop Data Protection & Grievance Desk",
      email: "grievance@campusdrop.in",
      slaHours: 48,
    },
    dataProcessors: ["PostgreSQL", "Redis/BullMQ", "S3/R2 Object Storage", "Razorpay", "Stripe"],
    user,
    consents: consents.rows,
    orders: orders.rows,
  });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  if (!user) return unauthorizedResponse();

  const body = await req.json().catch(() => ({}));
  const parsed = dpdpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid DPDP request" }, { status: 400 });
  }

  if (parsed.data.action === "RECORD_CONSENT") {
    const ipHash = crypto
      .createHash("sha256")
      .update(req.headers.get("x-forwarded-for") || "127.0.0.1")
      .digest("hex")
      .slice(0, 16);

    await dbQuery(
      `INSERT INTO consent_logs (id, user_id, purpose, granted, ip_hash) VALUES ($1, $2, $3, $4, $5)`,
      [`cns_${crypto.randomUUID().slice(0, 10)}`, user.id, parsed.data.purpose, parsed.data.granted, ipHash],
    );
    return NextResponse.json({ ok: true, purpose: parsed.data.purpose, granted: parsed.data.granted });
  }

  // Anonymize PII while preserving statutory GST/tax ledger records
  await dbTransaction(async (tx) => {
    await tx.query(
      `UPDATE users SET email = $1, name = 'Deleted User (DPDP)' WHERE id = $2`,
      [`deleted_${user.id}@anonymized.local`, user.id],
    );
    await tx.query("DELETE FROM consent_logs WHERE user_id = $1", [user.id]);
  });

  return NextResponse.json({ ok: true, anonymized: true });
}
