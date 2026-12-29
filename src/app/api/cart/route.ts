import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbQuery, dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { getSessionFromRequest, GUEST_CART_COOKIE_NAME } from "@/lib/auth";
import {
  calculateBulkPricing,
  type CartLineInput,
  type FitType,
  type GarmentType,
} from "@/lib/pricing";

const lineSchema = z.object({
  collegeId: z.string().min(1),
  collegeName: z.string().min(1),
  garment: z.enum(["HOODIE", "TEE", "POLO", "SWEATSHIRT"]),
  gsm: z.number().int().min(180).max(500),
  fit: z.enum(["OVERSIZED_BOXY", "REGULAR_UNISEX", "FITTED_WOMENS"]),
  colorName: z.string().min(1),
  colorHex: z.string().min(4),
  size: z.enum(["XS", "S", "M", "L", "XL", "XXL"]),
  quantity: z.number().int().min(1).max(500),
  zoneArtwork: z
    .object({
      frontChest: z.string().optional(),
      backPrint: z.string().optional(),
      leftSleeve: z.string().optional(),
    })
    .optional(),
  nickname: z.string().max(32).optional(),
  rollNumber: z.string().max(32).optional(),
  fulfillmentLeg: z.enum(["BULK_CAMPUS_DROP", "INDIVIDUAL_COURIER"]).default("BULK_CAMPUS_DROP"),
});

const addCartSchema = z.object({
  lines: z.array(lineSchema).min(1).max(100),
  promoCode: z.string().max(24).optional().nullable(),
  buyerState: z.string().max(8).optional(),
  buyerCountry: z.string().max(4).optional(),
});

const patchCartSchema = z.object({
  promoCode: z.string().max(24).optional().nullable(),
  buyerState: z.string().max(8).optional(),
  buyerCountry: z.string().max(4).optional(),
  lineId: z.string().optional(),
  quantity: z.number().int().min(1).max(500).optional(),
});

async function resolveOrCreateCart(req: NextRequest): Promise<{
  cartId: string;
  guestToken: string | null;
  isNewGuest: boolean;
}> {
  const user = getSessionFromRequest(req);
  if (user) {
    const existing = await dbQuery<{ id: string }>(
      "SELECT id FROM carts WHERE user_id = $1 LIMIT 1",
      [user.id],
    );
    if (existing.rows[0]) {
      return { cartId: existing.rows[0].id, guestToken: null, isNewGuest: false };
    }
    const cartId = `crt_${crypto.randomUUID()}`;
    await dbQuery(
      "INSERT INTO carts (id, user_id, buyer_state, buyer_country) VALUES ($1, $2, 'KA', 'IN')",
      [cartId, user.id],
    );
    return { cartId, guestToken: null, isNewGuest: false };
  }

  const incomingGuest = req.cookies.get(GUEST_CART_COOKIE_NAME)?.value;
  if (incomingGuest) {
    const existing = await dbQuery<{ id: string }>(
      "SELECT id FROM carts WHERE guest_token = $1 LIMIT 1",
      [incomingGuest],
    );
    if (existing.rows[0]) {
      return { cartId: existing.rows[0].id, guestToken: incomingGuest, isNewGuest: false };
    }
  }

  const guestToken = incomingGuest || `gst_${crypto.randomUUID()}`;
  const cartId = `crt_${crypto.randomUUID()}`;
  await dbQuery(
    "INSERT INTO carts (id, guest_token, buyer_state, buyer_country) VALUES ($1, $2, 'KA', 'IN')",
    [cartId, guestToken],
  );
  return { cartId, guestToken, isNewGuest: true };
}

async function loadCartPayload(cartId: string) {
  const cartRes = await dbQuery<{
    id: string;
    promo_code: string | null;
    buyer_state: string;
    buyer_country: string;
  }>("SELECT id, promo_code, buyer_state, buyer_country FROM carts WHERE id = $1", [cartId]);
  const cart = cartRes.rows[0];

  const linesRes = await dbQuery<{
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
  }>("SELECT * FROM cart_lines WHERE cart_id = $1 ORDER BY created_at ASC", [cartId]);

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

  const uniqueLegs = new Set(mappedLines.map((l) => l.fulfillmentLeg)).size || 1;
  const quote = calculateBulkPricing({
    lines: mappedLines,
    promoCode: cart?.promo_code ?? null,
    buyerState: cart?.buyer_state ?? "KA",
    buyerCountry: cart?.buyer_country ?? "IN",
    splitFulfillmentCount: uniqueLegs,
  });

  return {
    cart: {
      id: cartId,
      promoCode: cart?.promo_code ?? null,
      buyerState: cart?.buyer_state ?? "KA",
      buyerCountry: cart?.buyer_country ?? "IN",
      lines: mappedLines,
      splitLegs: uniqueLegs,
    },
    quote,
  };
}

function attachGuestCookie(res: NextResponse, guestToken: string | null) {
  if (guestToken) {
    res.cookies.set(GUEST_CART_COOKIE_NAME, guestToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  }
  return res;
}

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const { cartId, guestToken } = await resolveOrCreateCart(req);
  const payload = await loadCartPayload(cartId);
  return attachGuestCookie(NextResponse.json(payload), guestToken);
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => ({}));
  const parsed = addCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart line payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const { cartId, guestToken } = await resolveOrCreateCart(req);

  await dbTransaction(async (tx) => {
    if (parsed.data.promoCode !== undefined || parsed.data.buyerState || parsed.data.buyerCountry) {
      await tx.query(
        `UPDATE carts SET
           promo_code = COALESCE($1, promo_code),
           buyer_state = COALESCE($2, buyer_state),
           buyer_country = COALESCE($3, buyer_country),
           updated_at = NOW()
         WHERE id = $4`,
        [
          parsed.data.promoCode ?? null,
          parsed.data.buyerState?.toUpperCase() ?? null,
          parsed.data.buyerCountry?.toUpperCase() ?? null,
          cartId,
        ],
      );
    }

    for (const ln of parsed.data.lines) {
      const lineId = `ln_${crypto.randomUUID().slice(0, 12)}`;
      await tx.query(
        `INSERT INTO cart_lines (id, cart_id, college_id, college_name, garment, gsm, fit, color_name, color_hex, size, quantity, zone_artwork, nickname, roll_number, fulfillment_leg)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15)`,
        [
          lineId,
          cartId,
          ln.collegeId,
          ln.collegeName,
          ln.garment,
          ln.gsm,
          ln.fit,
          ln.colorName,
          ln.colorHex,
          ln.size,
          ln.quantity,
          JSON.stringify(ln.zoneArtwork ?? {}),
          ln.nickname ?? null,
          ln.rollNumber ?? null,
          ln.fulfillmentLeg,
        ],
      );
    }
  });

  const payload = await loadCartPayload(cartId);
  return attachGuestCookie(NextResponse.json(payload, { status: 201 }), guestToken);
}

export async function PATCH(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => ({}));
  const parsed = patchCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart update" }, { status: 400 });
  }

  const { cartId, guestToken } = await resolveOrCreateCart(req);

  if (parsed.data.lineId && parsed.data.quantity !== undefined) {
    await dbQuery("UPDATE cart_lines SET quantity = $1 WHERE id = $2 AND cart_id = $3", [
      parsed.data.quantity,
      parsed.data.lineId,
      cartId,
    ]);
  }

  if (
    parsed.data.promoCode !== undefined ||
    parsed.data.buyerState !== undefined ||
    parsed.data.buyerCountry !== undefined
  ) {
    await dbQuery(
      `UPDATE carts SET
         promo_code = $1,
         buyer_state = COALESCE($2, buyer_state),
         buyer_country = COALESCE($3, buyer_country),
         updated_at = NOW()
       WHERE id = $4`,
      [
        parsed.data.promoCode === "" ? null : (parsed.data.promoCode ?? null),
        parsed.data.buyerState?.toUpperCase() ?? null,
        parsed.data.buyerCountry?.toUpperCase() ?? null,
        cartId,
      ],
    );
  }

  const payload = await loadCartPayload(cartId);
  return attachGuestCookie(NextResponse.json(payload), guestToken);
}

export async function DELETE(req: NextRequest) {
  await ensureSeeded();
  const lineId = req.nextUrl.searchParams.get("lineId");
  const { cartId, guestToken } = await resolveOrCreateCart(req);

  if (lineId) {
    await dbQuery("DELETE FROM cart_lines WHERE id = $1 AND cart_id = $2", [lineId, cartId]);
  } else {
    await dbQuery("DELETE FROM cart_lines WHERE cart_id = $1", [cartId]);
  }

  const payload = await loadCartPayload(cartId);
  return attachGuestCookie(NextResponse.json(payload), guestToken);
}
