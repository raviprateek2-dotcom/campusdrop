"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { Lock, Clock, Layers } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface DropDetail {
  drop: {
    id: string;
    slug: string;
    title: string;
    college_name: string;
    garment: string;
    gsm: number;
    fit: string;
    base_price_inr: number;
    moq_target: number;
    current_orders: number;
    moq_progress_pct: number;
    cutoff_at: string;
    status: string;
    preview_url: string;
    mou_badge: string;
  };
  printBundleMetadata: {
    bundleId: string;
    formats: string[];
    pantoneCodes: string[];
    threadCodes: string[];
  };
}

export default function DropDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { user, loginAsRole } = useApp();
  const [data, setData] = useState<DropDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`/api/drops/${encodeURIComponent(slug)}`);
    if (!res.ok) {
      const d = (await res.json()) as { error?: string };
      setError(d.error ?? "Drop unavailable");
      return;
    }
    setData((await res.json()) as DropDetail);
  };

  useEffect(() => {
    void load();
  }, [slug]);

  const handleReserveMoq = async () => {
    setMsg(null);
    if (!user) await loginAsRole("STUDENT");
    const res = await fetch(`/api/drops/${encodeURIComponent(slug)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: 1 }),
    });
    const out = (await res.json()) as { current_orders?: number; nextStatus?: string; error?: string };
    if (res.ok) {
      setMsg(`MOQ slot reserved! Drop count: ${out.current_orders} (${out.nextStatus})`);
      void load();
    } else {
      setMsg(out.error ?? "Could not reserve slot");
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-black">Drop Unavailable</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{error}</p>
        <Link href="/gallery" className="inline-block rounded-md px-4 py-2 text-sm font-bold card-surface">
          Return to Gallery
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-sm">Loading drop...</div>;
  }

  const { drop, printBundleMetadata } = data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Image
          src={drop.preview_url}
          alt={drop.title}
          width={900}
          height={1120}
          priority
          className="w-full aspect-[900/1120] object-contain card-surface p-4"
        />
      </div>

      <div className="lg:col-span-7 space-y-6">
        <div className="flex items-center gap-2 text-xs font-bold">
          <span>{drop.college_name}</span>
          <span className="rounded px-2 py-0.5" style={{ backgroundColor: "var(--badge-mou-bg)", color: "var(--badge-mou-fg)" }}>
            {drop.mou_badge === "OFFICIAL_MOU" ? "Official MOU" : "Campus-Inspired / Unofficial"}
          </span>
          <span className="rounded px-2 py-0.5 elevated-surface font-mono text-[10px]">
            Batch Lead Time: 12–16 Days • MOQ Guardrail: AUTO_REFUND
          </span>
        </div>

        <h1 className="text-3xl font-black tracking-tight">{drop.title}</h1>
        <div className="text-2xl font-black">₹{drop.base_price_inr.toLocaleString("en-IN")}</div>
        <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
          {drop.garment} • {drop.gsm} GSM • {drop.fit} • Status: {drop.status}
        </div>

        <div className="rounded-xl p-5 elevated-surface space-y-3">
          <div className="flex justify-between text-xs font-bold">
            <span>MOQ Production Lock Progress</span>
            <span>{drop.current_orders} / {drop.moq_target} units ({drop.moq_progress_pct}%)</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-black/10 overflow-hidden">
            <div
              className="h-full"
              style={{ width: `${drop.moq_progress_pct}%`, backgroundColor: "var(--accent-primary)" }}
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
            <Clock className="h-3.5 w-3.5" />
            Cutoff: {new Date(drop.cutoff_at).toLocaleString()}
          </div>
        </div>

        <div className="rounded-xl p-4 card-surface text-xs space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <Layers className="h-4 w-4" />
            Press-Ready Metadata (Private Print Master Protected)
          </div>
          <div>Bundle ID: {printBundleMetadata.bundleId} • Formats: {printBundleMetadata.formats.join(", ")}</div>
          <div>Pantone: {printBundleMetadata.pantoneCodes.join(", ")} • Threads: {printBundleMetadata.threadCodes.join(", ")}</div>
        </div>

        {msg && <p className="text-xs font-semibold">{msg}</p>}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleReserveMoq()}
            className="inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            <Lock className="h-4 w-4" />
            Reserve Atomic MOQ Unit
          </button>
          <Link href="/cart" className="rounded-md px-5 py-3 text-sm font-bold card-surface">
            Configure Bulk Cart
          </Link>
        </div>
      </div>
    </div>
  );
}
