"use client";

import React from "react";
import Link from "next/link";
import { X, Trash2, ArrowRight } from "lucide-react";
import { useApp } from "./AppProvider";

export function CartDrawer() {
  const { cart, quote, cartOpen, setCartOpen, refreshCart } = useApp();

  if (!cartOpen) return null;

  const removeLine = async (lineId: string) => {
    await fetch(`/api/cart?lineId=${encodeURIComponent(lineId)}`, { method: "DELETE" });
    await refreshCart();
  };

  const totalUnits = quote?.totalUnits ?? 0;
  const nextTier = totalUnits < 10 ? 10 : totalUnits < 25 ? 25 : totalUnits < 50 ? 50 : 50;
  const progress = Math.min(100, Math.round((totalUnits / nextTier) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-md flex-col justify-between p-5 shadow-2xl"
        style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" }}
      >
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
          <div>
            <h2 className="text-lg font-bold">Bulk Cart ({totalUnits} units)</h2>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Tier: {quote?.tierLabel ?? "1-9 Individual"} • {quote?.appliedDiscountPct ?? 0}% off
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart drawer"
            className="rounded-md p-1.5 card-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-3 rounded-lg p-3 elevated-surface">
          <div className="flex justify-between text-xs font-medium mb-1">
            <span>Bulk Tier Unlock</span>
            <span>{totalUnits}/{nextTier} units</span>
          </div>
          <div className="h-2 w-full rounded-full bg-black/10 overflow-hidden">
            <div
              className="h-full transition-all"
              style={{ width: `${progress}%`, backgroundColor: "var(--accent-primary)" }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {!cart || cart.lines.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
              Your bulk cart is empty. Add custom garments or clone a campus drop.
            </div>
          ) : (
            cart.lines.map((line) => (
              <div key={line.lineId} className="rounded-lg p-3 card-surface flex items-start justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-sm">
                    {line.collegeName} — {line.garment} ({line.gsm} GSM)
                  </div>
                  <div style={{ color: "var(--text-secondary)" }}>
                    {line.fit} • {line.colorName} • Size {line.size} × {line.quantity}
                  </div>
                  {(line.nickname || line.rollNumber) && (
                    <div className="font-mono text-[11px]">
                      Personalization: {line.nickname} {line.rollNumber}
                    </div>
                  )}
                  <div className="inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold elevated-surface">
                    {line.fulfillmentLeg}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void removeLine(line.lineId)}
                  aria-label="Remove cart line"
                  className="p-1 opacity-70 hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t pt-4 space-y-3" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex justify-between text-sm font-semibold">
            <span>Estimated Grand Total (incl. GST)</span>
            <span>₹{quote?.grandTotalInr?.toLocaleString("en-IN") ?? "0"}</span>
          </div>
          <Link
            href="/cart"
            onClick={() => setCartOpen(false)}
            className="flex w-full items-center justify-center gap-2 rounded-md py-2.5 text-sm font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            Open Full Bulk Cart & Checkout
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
