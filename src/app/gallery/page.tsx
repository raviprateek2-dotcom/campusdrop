"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { Palette, ShoppingBag, ShieldAlert, Box, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { GarmentStageClient } from "@/components/three/GarmentStageClient";
import { CollegeLogo } from "@/components/CollegeLogo";

interface GalleryItem {
  id: string;
  slug: string;
  title: string;
  college_id: string;
  college_name: string;
  college_short_name: string;
  garment: string;
  gsm: number;
  fit: string;
  color_name: string;
  color_hex: string;
  aesthetic: string;
  mou_badge: string;
  preview_url: string;
  consent_release_id: string;
}

export default function GalleryPage() {
  const { user, refreshCart, setCartOpen } = useApp();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [inspectItem, setInspectItem] = useState<GalleryItem | null>(null);
  const [filters, setFilters] = useState({
    garment: "",
    aesthetic: "",
    mou: "",
  });

  const load = useCallback(async () => {
    const sp = new URLSearchParams();
    if (filters.garment) sp.set("garment", filters.garment);
    if (filters.aesthetic) sp.set("aesthetic", filters.aesthetic);
    if (filters.mou) sp.set("mou", filters.mou);
    const res = await fetch(`/api/gallery?${sp.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as { items: GalleryItem[] };
      setItems(data.items);
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  const shopThisFit = async (item: GalleryItem) => {
    await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines: [
          {
            collegeId: item.college_id,
            collegeName: item.college_name,
            garment: item.garment,
            gsm: item.gsm,
            fit: item.fit,
            colorName: item.color_name,
            colorHex: item.color_hex,
            size: "L",
            quantity: 1,
            fulfillmentLeg: "BULK_CAMPUS_DROP",
          },
        ],
      }),
    });
    await refreshCart();
    setCartOpen(true);
  };

  const triggerTakedown = async (id: string) => {
    const res = await fetch("/api/admin/takedown", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "GALLERY_ITEM",
        targetId: id,
        action: "TAKEDOWN",
        reason: "Instant gallery moderation takedown",
      }),
    });
    if (res.ok) void load();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">Campus Design Gallery</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Filter by garment, aesthetic, or Official MOU status. Every design includes consent release metadata and one-click Customizer cloning.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filter by garment"
          value={filters.garment}
          onChange={(e) => setFilters({ ...filters, garment: e.target.value })}
          className="rounded-md px-3 py-2 text-sm card-surface"
        >
          <option value="">All Garments</option>
          <option value="HOODIE">Hoodie</option>
          <option value="TEE">Tee</option>
          <option value="POLO">Polo</option>
          <option value="SWEATSHIRT">Sweatshirt</option>
        </select>

        <select
          aria-label="Filter by aesthetic"
          value={filters.aesthetic}
          onChange={(e) => setFilters({ ...filters, aesthetic: e.target.value })}
          className="rounded-md px-3 py-2 text-sm card-surface"
        >
          <option value="">All Aesthetics</option>
          <option value="Heritage">Heritage</option>
          <option value="Architectural">Architectural</option>
          <option value="Retro">Retro</option>
          <option value="Fest">Fest</option>
        </select>

        <select
          aria-label="Filter by MOU badge"
          value={filters.mou}
          onChange={(e) => setFilters({ ...filters, mou: e.target.value })}
          className="rounded-md px-3 py-2 text-sm card-surface"
        >
          <option value="">All Verification</option>
          <option value="OFFICIAL_MOU">Official MOU</option>
          <option value="CAMPUS_INSPIRED">Campus-Inspired</option>
        </select>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl p-5 card-surface flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold gap-2">
                <span className="inline-flex items-center gap-2">
                  <CollegeLogo collegeKey={item.college_id} shortName={item.college_short_name} size={24} />
                  {item.college_name}
                </span>
                <span
                  className="rounded px-2 py-0.5 text-[10px]"
                  style={{
                    backgroundColor: item.mou_badge === "OFFICIAL_MOU" ? "var(--badge-mou-bg)" : "var(--bg-elevated)",
                    color: item.mou_badge === "OFFICIAL_MOU" ? "var(--badge-mou-fg)" : "var(--text-primary)",
                  }}
                >
                  {item.mou_badge === "OFFICIAL_MOU" ? "Official MOU" : "Campus-Inspired"}
                </span>
              </div>

              <Image
                src={item.preview_url}
                alt={item.title}
                width={900}
                height={1120}
                className="w-full aspect-[900/1120] object-contain elevated-surface p-2"
              />

              <div>
                <h2 className="font-bold text-base">{item.title}</h2>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  {item.garment} • {item.gsm} GSM • {item.fit} • {item.aesthetic}
                </p>
                <p className="text-[11px] font-mono mt-1 opacity-75">
                  Release: {item.consent_release_id}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/customize?clone=${encodeURIComponent(item.slug)}&college=${encodeURIComponent(item.college_id)}&garment=${item.garment}&gsm=${item.gsm}&fit=${item.fit}&color=${encodeURIComponent(item.color_name)}&hex=${encodeURIComponent(item.color_hex)}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md py-2 px-3 text-xs font-bold elevated-surface"
              >
                <Palette className="h-3.5 w-3.5" />
                Clone into Customizer
              </Link>
              <button
                type="button"
                onClick={() => void shopThisFit(item)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md py-2 px-3 text-xs font-bold"
                style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Steal This Fit
              </button>
              <button
                type="button"
                onClick={() => setInspectItem(item)}
                className="inline-flex items-center justify-center gap-1 rounded-md py-2 px-3 text-xs font-mono card-surface"
              >
                <Box className="h-3.5 w-3.5" />
                3D
              </button>
              {user?.role === "ADMIN" && (
                <button
                  type="button"
                  onClick={() => void triggerTakedown(item.id)}
                  aria-label="Admin instant takedown"
                  className="rounded-md p-2 text-xs font-bold text-red-600 card-surface"
                >
                  <ShieldAlert className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {inspectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl card-surface p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
              <div>
                <div className="text-xs font-mono uppercase" style={{ color: "var(--text-secondary)" }}>
                  {inspectItem.college_name} • 3D Depth Inspection
                </div>
                <h3 className="font-serif text-xl font-semibold">{inspectItem.title}</h3>
              </div>
              <button type="button" onClick={() => setInspectItem(null)} aria-label="Close 3D modal" className="p-1.5 card-surface">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-80 w-full elevated-surface">
              <GarmentStageClient
                garment={inspectItem.garment as "HOODIE" | "TEE" | "POLO" | "SWEATSHIRT"}
                fit={inspectItem.fit as "OVERSIZED_BOXY" | "REGULAR_UNISEX" | "FITTED_WOMENS"}
                colorHex={inspectItem.color_hex}
                frontChest={inspectItem.title}
                collegeLabel={inspectItem.college_short_name}
                autoRotate
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
