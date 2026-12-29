import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbQuery, dbTransaction } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { getSessionFromRequest, unauthorizedResponse } from "@/lib/auth";
import { buildPrintMasterBundle } from "@/lib/storage";

const reserveSchema = z.object({
  quantity: z.number().int().min(1).max(200),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  await ensureSeeded();
  const { slug } = await context.params;

  const res = await dbQuery<{
    id: string;
    slug: string;
    title: string;
    college_id: string;
    garment: string;
    gsm: number;
    fit: string;
    base_price_inr: string;
    moq_target: number;
    current_orders: number;
    cutoff_at: string;
    status: string;
    takedown_active: boolean;
    preview_url: string;
    print_master_key: string;
    aesthetic: string;
    mou_badge: string;
    college_name: string;
    college_short_name: string;
  }>(
    `SELECT d.*, c.name AS college_name, c.short_name AS college_short_name
     FROM drops d
     JOIN colleges c ON c.id = d.college_id
     WHERE d.slug = $1 OR d.id = $1
     LIMIT 1`,
    [slug],
  );

  const drop = res.rows[0];
  if (!drop) {
    return NextResponse.json({ error: "Drop not found" }, { status: 404 });
  }
  if (drop.takedown_active) {
    return NextResponse.json(
      { error: "This drop has been removed under IP/Brand takedown policy", takedown: true },
      { status: 410 },
    );
  }

  // Strictly separate public preview_url from signed print master bundle
  const printBundle = buildPrintMasterBundle({
    designId: drop.id,
    previewSlug: drop.preview_url.replace("/api/storage/public/", ""),
    zone: "FRONT_CHEST",
  });

  return NextResponse.json({
    drop: {
      ...drop,
      base_price_inr: Number(drop.base_price_inr),
      moq_progress_pct: Math.min(100, Math.round((drop.current_orders / drop.moq_target) * 100)),
    },
    printBundleMetadata: {
      bundleId: printBundle.bundleId,
      formats: printBundle.formats,
      placementCoords: printBundle.placementCoords,
      pantoneCodes: printBundle.pantoneCodes,
      threadCodes: printBundle.threadCodes,
    },
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  await ensureSeeded();
  const user = getSessionFromRequest(req);
  if (!user) {
    return unauthorizedResponse("Sign in to reserve MOQ units on this drop");
  }

  const { slug } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = reserveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reservation quantity" }, { status: 400 });
  }

  const result = await dbTransaction(async (tx) => {
    const locked = await tx.query<{
      id: string;
      status: string;
      takedown_active: boolean;
      moq_target: number;
      current_orders: number;
      cutoff_at: string;
    }>(
      `SELECT id, status, takedown_active, moq_target, current_orders, cutoff_at::text
       FROM drops WHERE slug = $1 OR id = $1 FOR UPDATE`,
      [slug],
    );

    const drop = locked.rows[0];
    if (!drop) return { status: 404 as const, error: "Drop not found" };
    if (drop.takedown_active) return { status: 410 as const, error: "Drop taken down" };
    if (drop.status !== "OPEN") {
      return { status: 409 as const, error: `Drop is ${drop.status} and no longer accepting locks` };
    }
    if (new Date(drop.cutoff_at).getTime() <= Date.now()) {
      return { status: 409 as const, error: "Drop cutoff window has closed" };
    }

    const nextOrders = drop.current_orders + parsed.data.quantity;
    const nextStatus = nextOrders >= drop.moq_target ? "LOCKED" : "OPEN";

    await tx.query(
      `UPDATE drops SET current_orders = $1, status = $2 WHERE id = $3`,
      [nextOrders, nextStatus, drop.id],
    );

    return {
      status: 200 as const,
      dropId: drop.id,
      current_orders: nextOrders,
      moq_target: drop.moq_target,
      nextStatus,
    };
  });

  if (result.status !== 200) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
