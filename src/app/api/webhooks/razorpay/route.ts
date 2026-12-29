import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { verifyRazorpaySignature } from "@/lib/webhooks";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const rawBody = await req.text();
  const sig = req.headers.get("x-razorpay-signature");

  if (!verifyRazorpaySignature(rawBody, sig)) {
    return NextResponse.json({ error: "Invalid Razorpay signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as {
    id?: string;
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number } } };
  };

  const eventId = payload.id || req.headers.get("x-razorpay-event-id") || "";
  const eventType = payload.event || "payment.captured";
  if (!eventId) {
    return NextResponse.json({ error: "Missing event_id" }, { status: 400 });
  }

  const outcome = await dbTransaction(async (tx) => {
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO webhook_events (id, provider, event_id, event_type, payload_json)
       VALUES ($1, 'razorpay', $2, $3, $4::jsonb)
       ON CONFLICT (provider, event_id) DO NOTHING
       RETURNING id`,
      [`wh_${crypto.randomUUID().slice(0, 10)}`, eventId, eventType, rawBody],
    );

    if (inserted.rows.length === 0) {
      return { deduplicated: true };
    }

    const orderId = payload.payload?.payment?.entity?.order_id;
    const amountPaise = payload.payload?.payment?.entity?.amount ?? 0;

    if (orderId && eventType === "refund.processed") {
      const refundInr = amountPaise / 100;
      await tx.query(`UPDATE orders SET payment_status = 'REFUNDED' WHERE id = $1`, [orderId]);
      await tx.query(
        `INSERT INTO ledger_entries (id, order_id, entry_type, amount_inr, provider, provider_ref)
         VALUES ($1, $2, 'REFUND', $3, 'razorpay', $4)`,
        [`ldg_${crypto.randomUUID().slice(0, 10)}`, orderId, refundInr, eventId],
      );
      await tx.query(
        `INSERT INTO ledger_entries (id, order_id, entry_type, amount_inr, provider, provider_ref)
         VALUES ($1, $2, 'CREDIT_NOTE', $3, 'razorpay', $4)`,
        [`cn_${crypto.randomUUID().slice(0, 10)}`, orderId, refundInr, `cn_${eventId}`],
      );
    }

    return { deduplicated: false };
  });

  logger.info({ provider: "razorpay", eventId, ...outcome }, "Razorpay webhook processed");
  return NextResponse.json({ ok: true, ...outcome });
}
