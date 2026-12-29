"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Plus, CheckCircle2, FileSpreadsheet } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function CartPage() {
  const { cart, quote, refreshCart, user, loginAsRole, utmSource, refCode } = useApp();
  const router = useRouter();
  const [promoInput, setPromoInput] = useState("");
  const [postalCode, setPostalCode] = useState("560001");
  const [hostelRoom, setHostelRoom] = useState("Hostel 4 • Room 218 • Gate 2");
  const [quoteMode, setQuoteMode] = useState<"COHORT_LINK" | "REP_QUOTE">("COHORT_LINK");
  const [keepsakeNote, setKeepsakeNote] = useState("");
  const [csvInput, setCsvInput] = useState("HOODIE,420,OVERSIZED_BOXY,Obsidian Charcoal,#18181B,L,12,BULK_CAMPUS_DROP\nTEE,240,REGULAR_UNISEX,Bone Ecru,#F5F2EB,M,15,INDIVIDUAL_COURIER");
  const [checkoutStatus, setCheckoutStatus] = useState<string | null>(null);

  const handleApplyPromoOrRegion = async (updates: {
    promoCode?: string | null;
    buyerState?: string;
    buyerCountry?: string;
  }) => {
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    await refreshCart();
  };

  const handleRemove = async (lineId: string) => {
    await fetch(`/api/cart?lineId=${encodeURIComponent(lineId)}`, { method: "DELETE" });
    await refreshCart();
  };

  const handleCsvImport = async () => {
    const rows = csvInput
      .split("\n")
      .map((r) => r.trim())
      .filter(Boolean);

    const lines = rows.map((row) => {
      const [garment, gsm, fit, colorName, colorHex, size, qty, leg] = row.split(",").map((s) => s.trim());
      return {
        collegeId: "col_iitb",
        collegeName: "IIT Bombay",
        garment: (["HOODIE", "TEE", "POLO", "SWEATSHIRT"].includes(garment) ? garment : "HOODIE") as "HOODIE" | "TEE" | "POLO" | "SWEATSHIRT",
        gsm: Number(gsm) || 420,
        fit: (["OVERSIZED_BOXY", "REGULAR_UNISEX", "FITTED_WOMENS"].includes(fit) ? fit : "OVERSIZED_BOXY") as "OVERSIZED_BOXY" | "REGULAR_UNISEX" | "FITTED_WOMENS",
        colorName: colorName || "Obsidian Charcoal",
        colorHex: colorHex || "#18181B",
        size: (["XS", "S", "M", "L", "XL", "XXL"].includes(size) ? size : "L") as "XS" | "S" | "M" | "L" | "XL" | "XXL",
        quantity: Math.max(1, Number(qty) || 1),
        fulfillmentLeg: (leg === "INDIVIDUAL_COURIER" ? "INDIVIDUAL_COURIER" : "BULK_CAMPUS_DROP") as "BULK_CAMPUS_DROP" | "INDIVIDUAL_COURIER",
      };
    });

    if (lines.length === 0) return;
    await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines }),
    });
    await refreshCart();
  };

  const handleCheckout = async () => {
    setCheckoutStatus(null);
    if (!user) {
      await loginAsRole("STUDENT");
    }
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        expectedPriceLockHash: quote?.priceLockHash,
        utmSource,
        refCode,
        provider: "razorpay",
      }),
    });
    const data = (await res.json()) as { orderId?: string; error?: string };
    if (res.ok && data.orderId) {
      await refreshCart();
      router.push(`/orders/${data.orderId}/track`);
    } else {
      setCheckoutStatus(data.error ?? "Checkout failed");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Bulk Cart &amp; Split-Fulfillment Checkout</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Server-locked volume tiers (1–9, 10–24, 25–49, 50+), MAX_OF_TIER_OR_PROMO stacking, and per-line GST slabs.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl p-5 card-surface space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <FileSpreadsheet className="h-4 w-4" style={{ color: "var(--accent-primary)" }} />
              Quick CSV / Size-Color Matrix Entry
            </div>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Format: <code className="font-mono break-all">GARMENT,GSM,FIT,COLOR_NAME,HEX,SIZE,QTY,FULFILLMENT_LEG</code>
            </p>
            <textarea
              rows={3}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              className="w-full rounded-md p-3 font-mono text-xs elevated-surface"
            />
            <button
              type="button"
              onClick={() => void handleCsvImport()}
              className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
            >
              <Plus className="h-3.5 w-3.5" />
              Import Matrix Lines
            </button>
          </div>

          <div className="space-y-3">
            {!cart || cart.lines.length === 0 ? (
              <div className="rounded-xl p-8 text-center card-surface text-sm" style={{ color: "var(--text-secondary)" }}>
                No items in cart yet. Use the CSV Matrix above or visit the Customizer.
              </div>
            ) : (
              cart.lines.map((line, idx) => {
                const priced = quote?.lines[idx];
                return (
                  <div key={line.lineId} className="rounded-xl p-4 card-surface flex items-start justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <div className="font-bold text-sm">
                        {line.collegeName} • {line.garment} ({line.gsm} GSM)
                      </div>
                      <div style={{ color: "var(--text-secondary)" }}>
                        {line.fit} • {line.colorName} • Size {line.size} × {line.quantity} units
                      </div>
                      <div className="font-mono text-[11px]">
                        Leg: {line.fulfillmentLeg} • HSN {priced?.hsnCode ?? "6110"} • GST {priced?.gstSlabPct ?? 5}%
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="font-bold text-sm">
                        ₹{priced?.lineTotalInr.toLocaleString("en-IN") ?? "—"}
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRemove(line.lineId)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl p-6 card-surface space-y-5 sticky top-24">
            <h2 className="text-lg font-bold">Server-Verified Pricing &amp; GST</h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 font-bold">
                <span>Buyer State (GST)</span>
                <select
                  value={cart?.buyerState ?? "KA"}
                  onChange={(e) => void handleApplyPromoOrRegion({ buyerState: e.target.value })}
                  className="w-full rounded-md px-2.5 py-2 elevated-surface"
                >
                  <option value="KA">KA (Intra-State CGST+SGST)</option>
                  <option value="MH">MH (Inter-State IGST)</option>
                  <option value="DL">DL (Inter-State IGST)</option>
                  <option value="WA">WA (Export Lane)</option>
                </select>
              </label>

              <label className="space-y-1 font-bold">
                <span>Country Lane</span>
                <select
                  value={cart?.buyerCountry ?? "IN"}
                  onChange={(e) => void handleApplyPromoOrRegion({ buyerCountry: e.target.value })}
                  className="w-full rounded-md px-2.5 py-2 elevated-surface"
                >
                  <option value="IN">India (INR + GST)</option>
                  <option value="AU">Australia (Export Zero-Rated)</option>
                </select>
              </label>
            </div>

            <div className="flex gap-2">
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo (CAMPUS10, FEST20)"
                className="flex-1 rounded-md px-3 py-2 text-xs elevated-surface"
              />
              <button
                type="button"
                onClick={() => void handleApplyPromoOrRegion({ promoCode: promoInput })}
                className="rounded-md px-3 py-2 text-xs font-bold card-surface"
              >
                Apply
              </button>
            </div>

            {quote && (
              <div className="space-y-2 border-t pt-4 text-xs" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="p-2.5 elevated-surface space-y-1">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>Free Campus Hub Shipping (10+ units)</span>
                    <span>{quote.totalUnits >= 10 ? "UNLOCKED" : `${10 - quote.totalUnits} more`}</span>
                  </div>
                  <div className="h-1.5 w-full bg-black/10 overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((quote.totalUnits / 10) * 100))}%`,
                        backgroundColor: "var(--accent-primary)",
                      }}
                    />
                  </div>
                </div>
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Estimated Lead Time</span>
                  <span>{quote.totalUnits >= 15 ? "12–16 days (Batch MOQ)" : "7–9 days (Single/Express)"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tier ({quote.tierLabel})</span>
                  <span>{quote.tierDiscountPct}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Applied Discount ({quote.stackingPolicy})</span>
                  <span>−₹{quote.totalDiscountInr.toLocaleString("en-IN")} ({quote.appliedDiscountPct}%)</span>
                </div>
                <div className="flex justify-between">
                  <span>Taxable Subtotal</span>
                  <span>₹{quote.taxableAmountInr.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST / SGST / IGST</span>
                  <span>
                    ₹{quote.cgstTotalInr} / ₹{quote.sgstTotalInr} / ₹{quote.igstTotalInr}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Split Shipping ({cart?.splitLegs ?? 1} leg)</span>
                  <span>₹{quote.shippingInr.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-base font-black" style={{ borderColor: "var(--border-subtle)" }}>
                  <span>Grand Total</span>
                  <span>
                    ₹{quote.grandTotalInr.toLocaleString("en-IN")} (≈ ${quote.grandTotalUsd ?? Math.round(quote.grandTotalInr * 1.2) / 100} USD)
                  </span>
                </div>
                <div className="text-[11px] font-mono opacity-80">
                  Gateway: {quote.gatewayRecommendation ?? "RAZORPAY_INR"} • COD: {quote.codEligible ? "Eligible" : "Disabled (Personalized/Export)"}
                </div>
                <div className="text-[11px] font-mono opacity-70">
                  Price Lock: {quote.priceLockHash} • Lane: {quote.taxLane}
                </div>
              </div>
            )}

            <div className="grid gap-2 text-xs">
              <input
                value={hostelRoom}
                onChange={(e) => setHostelRoom(e.target.value)}
                placeholder="Hostel + Room + Gate-Contact"
                className="w-full rounded-md px-3 py-2 elevated-surface"
              />
              <input
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="Delivery PIN / Postal Code (e.g. 560001)"
                className="w-full rounded-md px-3 py-2 elevated-surface font-mono"
              />
              <input
                value={keepsakeNote}
                onChange={(e) => setKeepsakeNote(e.target.value)}
                placeholder="Optional Keepsake Card Memory Note..."
                className="w-full rounded-md px-3 py-2 elevated-surface"
              />
              {(quote?.totalUnits ?? 0) >= 15 && (
                <div className="flex gap-2 pt-1 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => setQuoteMode("COHORT_LINK")}
                    className={`flex-1 py-1.5 border ${quoteMode === "COHORT_LINK" ? "elevated-surface font-bold" : "card-surface"}`}
                  >
                    Instant Cohort Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuoteMode("REP_QUOTE")}
                    className={`flex-1 py-1.5 border ${quoteMode === "REP_QUOTE" ? "elevated-surface font-bold" : "card-surface"}`}
                  >
                    Request Lock / Quote
                  </button>
                </div>
              )}
            </div>

            {checkoutStatus && <p className="text-xs text-red-600 font-medium">{checkoutStatus}</p>}

            <button
              type="button"
              disabled={!cart || cart.lines.length === 0}
              onClick={() => void handleCheckout()}
              className="flex w-full items-center justify-center gap-2 rounded-md py-3 text-sm font-bold disabled:opacity-50"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
            >
              <CheckCircle2 className="h-4 w-4" />
              Lock Price &amp; Place Split Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
