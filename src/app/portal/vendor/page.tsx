"use client";

import React, { useEffect, useState } from "react";
import { FileCode2, ShieldCheck, PackageCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface PurchaseOrder {
  orderId: string;
  status: string;
  grandTotalInr: number;
  sizeColorMatrix: Array<{
    lineId: string;
    collegeName: string;
    garment: string;
    gsm: number;
    fit: string;
    colorName: string;
    size: string;
    quantity: number;
  }>;
  printMasterSignedUrl: string;
  formats: string[];
  pantoneCodes: string[];
  threadCodes: string[];
}

export default function VendorPortalPage() {
  const { user, loginAsRole } = useApp();
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || (user.role !== "VENDOR" && user.role !== "ADMIN")) {
      setError("Vendor or Admin role required");
      return;
    }
    fetch("/api/vendor/pos")
      .then(async (res) => {
        if (!res.ok) {
          const d = (await res.json()) as { error?: string };
          setError(d.error ?? "Vendor or Admin role required");
          return;
        }
        setError(null);
        const d = (await res.json()) as { purchaseOrders: PurchaseOrder[] };
        setPos(d.purchaseOrders);
      })
      .catch(() => setError("Failed to load vendor POs"));
  }, [user]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-3xl font-serif font-semibold">Vendor Production Portal</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{error}</p>
        <button
          type="button"
          onClick={() => void loginAsRole("VENDOR")}
          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-widest"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
        >
          Sign in as Tirupur Knitwear Vendor
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="border-b pb-6 flex flex-wrap items-end justify-between gap-4" style={{ borderColor: "var(--border-subtle)" }}>
        <div>
          <div className="text-xs font-mono uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
            Tirupur Mill &amp; Print Atelier
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold tracking-tight">
            Vendor PO &amp; Press-Master Portal
          </h1>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 elevated-surface">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Signed Print Masters Active
        </span>
      </div>

      <div className="space-y-6">
        {pos.map((po) => (
          <div key={po.orderId} className="card-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
              <div>
                <div className="font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
                  PO #{po.orderId} • {po.status}
                </div>
                <div className="font-serif text-xl font-semibold">
                  ₹{po.grandTotalInr.toLocaleString("en-IN")} Batch Value
                </div>
              </div>
              <a
                href={po.printMasterSignedUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider"
                style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
              >
                <FileCode2 className="h-4 w-4" />
                Signed Press Bundle ({po.formats.join(" / ")})
              </a>
            </div>

            <div className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
              Pantone: {po.pantoneCodes.join(", ")} • Embroidery Threads: {po.threadCodes.join(", ")}
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {po.sizeColorMatrix.map((line) => (
                <div key={line.lineId} className="elevated-surface p-3 text-xs space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <PackageCheck className="h-3.5 w-3.5" />
                    {line.collegeName} — {line.garment} ({line.gsm} GSM)
                  </div>
                  <div className="font-mono" style={{ color: "var(--text-secondary)" }}>
                    {line.colorName} • Size {line.size} × {line.quantity} pcs
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
