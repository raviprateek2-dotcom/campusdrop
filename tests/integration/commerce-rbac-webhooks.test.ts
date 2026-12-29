import { describe, it, expect, beforeAll } from "vitest";
import crypto from "crypto";
import { NextRequest } from "next/server";
import { ensureSeeded } from "@/db/seed";
import { signSessionToken } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { POST as reserveDrop } from "@/app/api/drops/[slug]/route";
import { POST as adminTakedown, GET as getTakedownLogs } from "@/app/api/admin/takedown/route";
import { GET as trackOrder, POST as postTrackAction } from "@/app/api/orders/[id]/track/route";
import { POST as razorpayWebhook } from "@/app/api/webhooks/razorpay/route";
import { dbQuery } from "@/db/client";

function makeReq(url: string, opts: { method?: string; body?: unknown; rawBody?: string; headers?: Record<string, string>; role?: "STUDENT" | "CAMPUS_REP" | "ADMIN"; userId?: string } = {}) {
  const headers = new Headers(opts.headers);
  if (opts.role) {
    const token = signSessionToken({
      id: opts.userId ?? (opts.role === "ADMIN" ? "usr_admin_1" : opts.role === "CAMPUS_REP" ? "usr_rep_1" : "usr_student_1"),
      email: "test@campusdrop.in",
      name: "Test User",
      role: opts.role,
    });
    headers.set("authorization", `Bearer ${token}`);
  }
  const bodyStr = opts.rawBody ?? (opts.body ? JSON.stringify(opts.body) : undefined);
  return new NextRequest(url, {
    method: opts.method ?? "GET",
    headers,
    body: bodyStr,
  });
}

describe("Commerce, MOQ Locks, RBAC & Webhook Idempotency Integration", () => {
  beforeAll(async () => {
    await ensureSeeded();
  });

  it("enforces 401 and 403 on Admin Takedown & logs takedown_audit_log", async () => {
    // 401 unauthenticated
    const unauth = await adminTakedown(
      makeReq("http://localhost:3000/api/admin/takedown", {
        method: "POST",
        body: { targetType: "GALLERY_ITEM", targetId: "gal_5", action: "TAKEDOWN", reason: "IP test" },
      }),
    );
    expect(unauth.status).toBe(401);

    // 403 Student forbidden
    const forbidden = await adminTakedown(
      makeReq("http://localhost:3000/api/admin/takedown", {
        method: "POST",
        role: "STUDENT",
        body: { targetType: "GALLERY_ITEM", targetId: "gal_5", action: "TAKEDOWN", reason: "IP test" },
      }),
    );
    expect(forbidden.status).toBe(403);

    // 200 Admin allowed + restore
    const ok = await adminTakedown(
      makeReq("http://localhost:3000/api/admin/takedown", {
        method: "POST",
        role: "ADMIN",
        body: { targetType: "GALLERY_ITEM", targetId: "gal_5", action: "TAKEDOWN", reason: "IP verification audit" },
      }),
    );
    expect(ok.status).toBe(200);

    const logsRes = await getTakedownLogs(makeReq("http://localhost:3000/api/admin/takedown", { role: "ADMIN" }));
    const logsData = (await logsRes.json()) as { logs: Array<{ target_id: string }> };
    expect(logsData.logs.some((l) => l.target_id === "gal_5")).toBe(true);

    // Restore so UI gallery tests still see gal_5
    await adminTakedown(
      makeReq("http://localhost:3000/api/admin/takedown", {
        method: "POST",
        role: "ADMIN",
        body: { targetType: "GALLERY_ITEM", targetId: "gal_5", action: "RESTORE", reason: "Audit complete" },
      }),
    );
  });

  it("enforces row-level ownership on /api/orders/[id]/track and Campus Rep OTP handover", async () => {
    // Another student cannot access usr_student_1's order
    const forbidden = await trackOrder(
      makeReq("http://localhost:3000/api/orders/ord_demo_101/track", {
        role: "STUDENT",
        userId: "usr_other_student",
      }),
      { params: Promise.resolve({ id: "ord_demo_101" }) },
    );
    expect(forbidden.status).toBe(403);

    // Owner student can view split fulfillments
    const ownerRes = await trackOrder(
      makeReq("http://localhost:3000/api/orders/ord_demo_101/track", {
        role: "STUDENT",
        userId: "usr_student_1",
      }),
      { params: Promise.resolve({ id: "ord_demo_101" }) },
    );
    expect(ownerRes.status).toBe(200);
    const trackData = (await ownerRes.json()) as { fulfillments: Array<{ leg_type: string }> };
    expect(trackData.fulfillments.length).toBe(2);

    // Campus Rep verifies pickup OTP
    const handover = await postTrackAction(
      makeReq("http://localhost:3000/api/orders/ord_demo_101/track", {
        method: "POST",
        role: "CAMPUS_REP",
        body: { action: "VERIFY_HANDOVER", fulfillmentId: "ful_demo_bulk", otpOrQr: "482910" },
      }),
      { params: Promise.resolve({ id: "ord_demo_101" }) },
    );
    expect(handover.status).toBe(200);
  });

  it("deduplicates Razorpay webhooks on (provider, event_id) and records refund ledger", async () => {
    const env = getEnv();
    const rawBody = JSON.stringify({
      id: "evt_rzp_dedup_001",
      event: "refund.processed",
      payload: { payment: { entity: { order_id: "ord_demo_101", amount: 50000 } } },
    });
    const sig = crypto
      .createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest("hex");

    const first = await razorpayWebhook(
      makeReq("http://localhost:3000/api/webhooks/razorpay", {
        method: "POST",
        rawBody,
        headers: { "x-razorpay-signature": sig },
      }),
    );
    expect(first.status).toBe(200);
    const d1 = (await first.json()) as { deduplicated: boolean };
    expect(d1.deduplicated).toBe(false);

    const second = await razorpayWebhook(
      makeReq("http://localhost:3000/api/webhooks/razorpay", {
        method: "POST",
        rawBody,
        headers: { "x-razorpay-signature": sig },
      }),
    );
    expect(second.status).toBe(200);
    const d2 = (await second.json()) as { deduplicated: boolean };
    expect(d2.deduplicated).toBe(true);

    const ledger = await dbQuery("SELECT entry_type FROM ledger_entries WHERE provider_ref IN ('evt_rzp_dedup_001', 'cn_evt_rzp_dedup_001')");
    expect(ledger.rows.length).toBe(2);
    expect(ledger.rows.map((r) => r.entry_type).sort()).toEqual(["CREDIT_NOTE", "REFUND"]);
  });

  it("locks MOQ atomically when reaching moq_target", async () => {
    // drp_srcc_240 starts at 24/25
    const res = await reserveDrop(
      makeReq("http://localhost:3000/api/drops/srcc-north-campus-tee", {
        method: "POST",
        role: "STUDENT",
        body: { quantity: 1 },
      }),
      { params: Promise.resolve({ slug: "srcc-north-campus-tee" }) },
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as { nextStatus: string; current_orders: number };
    expect(data.current_orders).toBe(25);
    expect(data.nextStatus).toBe("LOCKED");

    // Subsequent reservation must return 409 Conflict
    const conflict = await reserveDrop(
      makeReq("http://localhost:3000/api/drops/srcc-north-campus-tee", {
        method: "POST",
        role: "STUDENT",
        body: { quantity: 1 },
      }),
      { params: Promise.resolve({ slug: "srcc-north-campus-tee" }) },
    );
    expect(conflict.status).toBe(409);
  });
});
