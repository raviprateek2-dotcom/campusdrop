import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { getSessionFromRequest, GUEST_CART_COOKIE_NAME, unauthorizedResponse } from "@/lib/auth";
import { calculateBulkPricing, type CartLineInput, type FitType, type GarmentType } from "@/lib/pricing";
import { enqueueWorkerJob } from "@/lib/queue";
import { logger, createCorrelationId } from "@/lib/logger";

const checkoutSchema = z.object({
  expectedPriceLockHash: z.string().optional(),
  utmSource: z.string().max(64).optional().nullable(),
  refCode: z.string().max(64).optional().nullable(),
  provider: z.enum(["razorpay", "stripe"]).default("razorpay"),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  if (!user) {
    return unauthorizedResponse("Please sign in to complete checkout");
  }

  const correlationId = createCorrelationId(req.headers.get("x-correlation-id"));
  const body = await req.json().catch(() => ({}));
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid checkout request" }, { status: 400 });
  }

  const guestToken = req.cookies.get(GUEST_CART_COOKIE_NAME)?.value;

  const result = await dbTransaction(async (tx) => {
    const cartRes = await tx.query<{
      id: string;
      promo_code: string | null;
      buyer_state: string;
      buyer_country: string;
    }>(
      `SELECT id, promo_code, buyer_state, buyer_country FROM carts
       WHERE user_id = $1 OR ($2::text IS NOT NULL AND guest_token = $2)
       ORDER BY (user_id = $1) DESC LIMIT 1 FOR UPDATE`,
      [user.id, guestToken ?? null],
    );

    const cart = cartRes.rows[0];
    if (!cart) {
      return { status: 400 as const, error: "Cart is empty" };
    }

    const linesRes = await tx.query<{
      id: string;
      college_id: string;
      college_name: string;
      garment: GarmentType;
      gsm: number;
      fit: FitType;
      color_name: string;
      color_hex: string;
      size: "XS" | "S" | "M" | "L" | "XL" | "XXL";
      quantity: number;
      zone_artwork: CartLineInput["zoneArtwork"];
      nickname: string | null;
      roll_number: string | null;
      fulfillment_leg: "BULK_CAMPUS_DROP" | "INDIVIDUAL_COURIER";
    }>("SELECT * FROM cart_lines WHERE cart_id = $1", [cart.id]);

    if (linesRes.rows.length === 0) {
      return { status: 400 as const, error: "Cart has no items" };
    }

    const mappedLines = linesRes.rows.map((r) => ({
      lineId: r.id,
      collegeId: r.college_id,
      collegeName: r.college_name,
      garment: r.garment,
      gsm: r.gsm,
      fit: r.fit,
      colorName: r.color_name,
      colorHex: r.color_hex,
      size: r.size,
      quantity: r.quantity,
      zoneArtwork: r.zone_artwork ?? {},
      nickname: r.nickname ?? undefined,
      rollNumber: r.roll_number ?? undefined,
      fulfillmentLeg: r.fulfillment_leg,
    }));

    const legs = Array.from(new Set(mappedLines.map((l) => l.fulfillmentLeg)));
    const quote = calculateBulkPricing({
      lines: mappedLines,
      promoCode: cart.promo_code,
      buyerState: cart.buyer_state,
      buyerCountry: cart.buyer_country,
      splitFulfillmentCount: legs.length,
    });

    if (
      parsed.data.expectedPriceLockHash &&
      parsed.data.expectedPriceLockHash !== quote.priceLockHash
    ) {
      return {
        status: 409 as const,
        error: "Cart pricing changed; please review updated server quote",
        quote,
      };
    }

    const orderId = `ord_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
    const primaryCollegeId = mappedLines[0]?.collegeId ?? "col_iitb";

    await tx.query(
      `INSERT INTO orders (id, user_id, college_id, status, currency, tax_lane, subtotal_inr, discount_inr, taxable_inr, cgst_inr, sgst_inr, igst_inr, shipping_inr, grand_total_inr, price_lock_hash, utm_source, ref_code, payment_status, lines_json)
       VALUES ($1,$2,$3,'PLACED',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'CAPTURED',$17::jsonb)`,
      [
        orderId,
        user.id,
        primaryCollegeId,
        quote.currency,
        quote.taxLane,
        quote.subtotalBeforeDiscountInr,
        quote.totalDiscountInr,
        quote.taxableAmountInr,
        quote.cgstTotalInr,
        quote.sgstTotalInr,
        quote.igstTotalInr,
        quote.shippingInr,
        quote.grandTotalInr,
        quote.priceLockHash,
        parsed.data.utmSource ?? null,
        parsed.data.refCode ?? null,
        JSON.stringify(mappedLines),
      ],
    );

    const nowIso = new Date().toISOString();
    const slaAt = new Date(Date.now() + 1000 * 60 * 60 * 72).toISOString();

    for (const leg of legs) {
      const fulId = `ful_${crypto.randomUUID().slice(0, 10)}`;
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      const qrToken = `CDQR:${orderId}:${fulId}:${otp}`;
      const milestones = [
        { stage: "ORDER_PLACED", label: "Order Placed", timestamp: nowIso, completed: true },
        { stage: "PROOF_LOCKED", label: "Proof Locked", timestamp: null, completed: false },
        { stage: "BLANK_SOURCED", label: "Blank Sourced", timestamp: null, completed: false },
        { stage: "PRINT_EMBROIDERY", label: "Print/Embroidery", timestamp: null, completed: false },
        { stage: "QC_PASS", label: "QC Pass", timestamp: null, completed: false },
        { stage: "DISPATCHED", label: "Dispatched", timestamp: null, completed: false },
        { stage: "HUB_ARRIVAL", label: "Hub/Gate Arrival", timestamp: null, completed: false },
        { stage: "DELIVERED", label: "Rep Handover / Delivered", timestamp: null, completed: false },
      ];

      await tx.query(
        `INSERT INTO order_fulfillments (id, order_id, leg_type, stage, milestones_json, qc_photo_url, campus_drop_pin, pickup_otp, pickup_qr_token, unclaimed_sla_at, tracking_code)
         VALUES ($1,$2,$3,'ORDER_PLACED',$4::jsonb,$5,$6,$7,$8,$9,$10)`,
        [
          fulId,
          orderId,
          leg,
          JSON.stringify(milestones),
          "/api/storage/public/qc-batch-101.svg",
          leg === "BULK_CAMPUS_DROP"
            ? "Campus Rep Hub • Main Gate Pavilion (Slot 4:00 PM - 6:30 PM)"
            : "Direct Courier • Express Air",
          leg === "BULK_CAMPUS_DROP" ? otp : null,
          leg === "BULK_CAMPUS_DROP" ? qrToken : null,
          leg === "BULK_CAMPUS_DROP" ? slaAt : null,
          `CD-${leg === "BULK_CAMPUS_DROP" ? "HUB" : "AIR"}-${orderId.slice(-6).toUpperCase()}`,
        ],
      );
    }

    await tx.query(
      `INSERT INTO ledger_entries (id, order_id, entry_type, amount_inr, provider, provider_ref)
       VALUES ($1, $2, 'CHARGE', $3, $4, $5)`,
      [
        `ldg_${crypto.randomUUID().slice(0, 10)}`,
        orderId,
        quote.grandTotalInr,
        parsed.data.provider,
        `pay_${orderId}`,
      ],
    );

    await tx.query("DELETE FROM cart_lines WHERE cart_id = $1", [cart.id]);

    return { status: 201 as const, orderId, quote, legs };
  });

  if (result.status !== 201) {
    return NextResponse.json(result, { status: result.status });
  }

  await enqueueWorkerJob("GENERATE_GST_INVOICE", { orderId: result.orderId });
  await enqueueWorkerJob("GENERATE_PO_ZIP", { orderId: result.orderId });

  logger.info({ correlationId, orderId: result.orderId, userId: user.id }, "Order checked out");
  return NextResponse.json(result, { status: 201 });
}
