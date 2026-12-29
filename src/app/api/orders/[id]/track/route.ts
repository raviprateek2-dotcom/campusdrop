import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbQuery, dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import {
  canAccessOwnedResource,
  forbiddenResponse,
  getSessionFromRequest,
  unauthorizedResponse,
} from "@/lib/auth";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("VERIFY_HANDOVER"),
    fulfillmentId: z.string().min(1),
    otpOrQr: z.string().min(4),
  }),
  z.object({
    action: z.literal("REPORT_DISPUTE"),
    reason: z.string().min(3).max(80),
    description: z.string().min(10).max(500),
    photoUrl: z.string().optional(),
  }),
]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  if (!user) {
    return unauthorizedResponse("Sign in to view order tracking");
  }

  const { id } = await context.params;
  const orderRes = await dbQuery<{
    id: string;
    user_id: string;
    college_id: string;
    status: string;
    currency: string;
    tax_lane: string;
    grand_total_inr: string;
    lines_json: unknown[];
    created_at: string;
  }>("SELECT * FROM orders WHERE id = $1 LIMIT 1", [id]);

  const order = orderRes.rows[0];
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (!canAccessOwnedResource(user, order.user_id, ["CAMPUS_REP", "VENDOR", "ADMIN"])) {
    return forbiddenResponse("You do not have access to track this order");
  }

  const fulRes = await dbQuery("SELECT * FROM order_fulfillments WHERE order_id = $1 ORDER BY leg_type ASC", [id]);
  const dispRes = await dbQuery("SELECT * FROM disputes WHERE order_id = $1 ORDER BY created_at DESC", [id]);

  return NextResponse.json({
    order: {
      ...order,
      grand_total_inr: Number(order.grand_total_inr),
    },
    fulfillments: fulRes.rows,
    disputes: dispRes.rows,
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  if (!user) {
    return unauthorizedResponse();
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tracking action" }, { status: 400 });
  }

  const orderRes = await dbQuery<{ id: string; user_id: string }>(
    "SELECT id, user_id FROM orders WHERE id = $1 LIMIT 1",
    [id],
  );
  const order = orderRes.rows[0];
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (parsed.data.action === "VERIFY_HANDOVER") {
    if (user.role !== "CAMPUS_REP" && user.role !== "ADMIN") {
      return forbiddenResponse("Only Campus Reps or Admins can verify pickup OTP/QR");
    }

    const { fulfillmentId, otpOrQr } = parsed.data;
    const result = await dbTransaction(async (tx) => {
      const fulRes = await tx.query<{
        id: string;
        pickup_otp: string | null;
        pickup_qr_token: string | null;
        milestones_json: Array<{ stage: string; label: string; timestamp: string | null; completed: boolean }>;
      }>(
        "SELECT id, pickup_otp, pickup_qr_token, milestones_json FROM order_fulfillments WHERE id = $1 AND order_id = $2 FOR UPDATE",
        [fulfillmentId, id],
      );
      const ful = fulRes.rows[0];
      if (!ful) return { status: 404 as const, error: "Fulfillment leg not found" };

      const match =
        otpOrQr.trim() === ful.pickup_otp || otpOrQr.trim() === ful.pickup_qr_token;
      if (!match) {
        return { status: 400 as const, error: "Pickup OTP or QR token does not match" };
      }

      const updatedMilestones = (ful.milestones_json ?? []).map((m) =>
        m.stage === "DELIVERED" ? { ...m, timestamp: new Date().toISOString(), completed: true } : m,
      );

      await tx.query(
        `UPDATE order_fulfillments
         SET stage = 'DELIVERED', handover_verified_by = $1, milestones_json = $2::jsonb, updated_at = NOW()
         WHERE id = $3`,
        [user.id, JSON.stringify(updatedMilestones), fulfillmentId],
      );
      return { status: 200 as const };
    });

    if (result.status !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true, stage: "DELIVERED" });
  }

  // REPORT_DISPUTE (48h unboxing window)
  if (!canAccessOwnedResource(user, order.user_id, ["ADMIN"])) {
    return forbiddenResponse("Only the order owner can file a defect dispute");
  }

  const disputeId = `dsp_${crypto.randomUUID().slice(0, 10)}`;
  await dbQuery(
    `INSERT INTO disputes (id, order_id, user_id, reason, description, photo_url, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'OPEN')`,
    [
      disputeId,
      id,
      user.id,
      parsed.data.reason,
      parsed.data.description,
      parsed.data.photoUrl ?? null,
    ],
  );

  return NextResponse.json({ ok: true, disputeId }, { status: 201 });
}
