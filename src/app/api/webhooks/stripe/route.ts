import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { verifyStripeSignature } from "@/lib/webhooks";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const rawBody = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!verifyStripeSignature(rawBody, sig)) {
    return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as {
    id?: string;
    type?: string;
    data?: { object?: { metadata?: { orderId?: string }; amount_refunded?: number } };
  };

  const eventId = payload.id || "";
  const eventType = payload.type || "payment_intent.succeeded";
  if (!eventId) {
    return NextResponse.json({ error: "Missing Stripe event id" }, { status: 400 });
  }

  const outcome = await dbTransaction(async (tx) => {
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO webhook_events (id, provider, event_id, event_type, payload_json)
       VALUES ($1, 'stripe', $2, $3, $4::jsonb)
       ON CONFLICT (provider, event_id) DO NOTHING
       RETURNING id`,
      [`wh_${crypto.randomUUID().slice(0, 10)}`, eventId, eventType, rawBody],
    );

    if (inserted.rows.length === 0) {
      return { deduplicated: true };
    }

    const orderId = payload.data?.object?.metadata?.orderId;
    if (orderId && eventType === "charge.refunded") {
      await tx.query(`UPDATE orders SET payment_status = 'REFUNDED' WHERE id = $1`, [orderId]);
      await tx.query(
        `INSERT INTO ledger_entries (id, order_id, entry_type, amount_inr, provider, provider_ref)
         VALUES ($1, $2, 'REFUND', $3, 'stripe', $4)`,
        [
          `ldg_${crypto.randomUUID().slice(0, 10)}`,
          orderId,
          (payload.data?.object?.amount_refunded ?? 0) / 100,
          eventId,
        ],
      );
    }

    return { deduplicated: false };
  });

  logger.info({ provider: "stripe", eventId, ...outcome }, "Stripe webhook processed");
  return NextResponse.json({ ok: true, ...outcome });
}
