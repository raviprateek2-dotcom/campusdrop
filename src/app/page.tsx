"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowRight, CheckCircle2, Layers, Shield, Truck, Building2, Palette } from "lucide-react";
import { GarmentStageClient } from "@/components/three/GarmentStageClient";
import type { LightingMood } from "@/components/three/GarmentRig3D";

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
}

const HERO_PRESETS = [
  { key: "iitb", label: "IIT Bombay", hex: "#14161B", chest: "POWAI ARCHIVE", back: "EST. 1958" },
  { key: "uwa", label: "UWA Perth", hex: "#003087", chest: "CRAWLEY HERITAGE", back: "WINTHROP '11" },
  { key: "iimk", label: "IIM Kozhikode", hex: "#4A1822", chest: "HILLTOP HERITAGE", back: "KAMPUS CLUB" },
] as const;

export default function HomePage() {
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [mood, setMood] = useState<LightingMood>("Studio");
  const [presetIdx, setPresetIdx] = useState(0);

  useEffect(() => {
    fetch("/api/gallery")
      .then((r) => r.json())
      .then((d: { items?: GalleryItem[] }) => setGallery((d.items ?? []).slice(0, 4)))
      .catch(() => setGallery([]));
  }, []);

  const activePreset = HERO_PRESETS[presetIdx];

  return (
    <div className="space-y-24 pb-12" data-campus={activePreset.key}>
      {/* ACT 1: EDITORIAL LUXURY HERO + 3D TURNTABLE */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="grid gap-12 lg:grid-cols-12 lg:items-center"
        >
          <div className="lg:col-span-6 space-y-6">
            <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
              Atelier Season &apos;26 • 240–420 GSM Heavyweight
            </div>
            <h1 className="text-4xl sm:text-6xl font-serif font-semibold tracking-tight leading-[1.03]">
              Campus Heritage, Tailored Like Couture.
            </h1>
            <p className="text-base sm:text-lg max-w-xl leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Architectural 420 GSM fleece and 240 GSM combed cotton for UWA Perth, IIM Kozhikode, IITs, NITs, and Delhi University—engineered with a live 3D UV studio, server-locked GST slabs, and gate-verified delivery.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/customize"
                className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-widest"
                style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
              >
                Enter 3D Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/gallery"
                className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-widest card-surface"
              >
                Lookbook Gallery
              </Link>
              <Link
                href="/drop/iitb-powai-420-hoodie"
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-mono uppercase tracking-wider elevated-surface"
              >
                Live Drop (21/25 MOQ)
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="card-surface p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-[11px] font-mono uppercase tracking-wider" style={{ borderColor: "var(--border-subtle)" }}>
                <span>3D Atelier Turntable • {activePreset.label}</span>
                <div className="flex gap-1">
                  {(["Studio", "Golden Hour", "Runway"] as LightingMood[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMood(m)}
                      className={`px-2 py-1 text-[10px] border ${mood === m ? "font-bold" : "opacity-65"}`}
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-80 w-full elevated-surface">
                <GarmentStageClient
                  garment="HOODIE"
                  fit="OVERSIZED_BOXY"
                  colorHex={activePreset.hex}
                  frontChest={activePreset.chest}
                  backPrint={activePreset.back}
                  collegeLabel={activePreset.label}
                  mood={mood}
                  autoRotate
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex gap-2">
                  {HERO_PRESETS.map((p, idx) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setPresetIdx(idx)}
                      className={`px-2.5 py-1 text-[11px] font-mono border ${presetIdx === idx ? "font-bold" : "opacity-65"}`}
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <Link href="/customize" className="text-xs font-mono underline">
                  Customize This Rig →
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ACT 2: FABRIC & CRAFT PROOF */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 border-t pt-12" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="mb-8 space-y-2">
          <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
            Act 02 • Mill-Direct GSM &amp; Fit Architecture
          </div>
          <h2 className="text-3xl font-serif font-semibold">No Thin Promo Blanks. Ever.</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            {
              title: "220–240 GSM Combed Jersey",
              tag: "HSN 6109 • Tees & Polos",
              desc: "Bio-washed 100% ring-spun cotton with high-rib collar memory and crisp puff/screen ink hold.",
            },
            {
              title: "350–420 GSM Loopback & Fleece",
              tag: "HSN 6110 • Hoodies & Crewnecks",
              desc: "Drop-shoulder boxy silhouettes, double-lined hoods, and zero-pilling Tirupur mill-certified fleece.",
            },
            {
              title: "3 Precision Fits",
              tag: "Boxy • Unisex • Fitted",
              desc: "Mix Oversized Boxy, Regular Unisex, and Fitted Women's cuts inside a single bulk club order.",
            },
          ].map((item) => (
            <div key={item.title} className="p-6 card-surface space-y-2">
              <div className="text-xs font-mono" style={{ color: "var(--accent-gold)" }}>{item.tag}</div>
              <h3 className="text-xl font-serif font-semibold">{item.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ACT 3: NANO BANANA LOOKBOOK PREVIEW STRIP */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 border-t pt-12" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
              Act 03 • Nano Banana Lookbook Archive
            </div>
            <h2 className="text-3xl font-serif font-semibold">Curated Campus Editions</h2>
          </div>
          <Link href="/gallery" className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider hover:underline">
            View Full Lookbook
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {gallery.map((item) => (
            <div key={item.id} className="p-4 card-surface flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono mb-2 uppercase">
                  <span>{item.college_short_name}</span>
                  <span
                    className="px-2 py-0.5"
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
                  className="w-full aspect-[900/1120] object-contain elevated-surface p-2 mb-3"
                />
                <h3 className="font-serif text-lg font-semibold">{item.title}</h3>
                <p className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
                  {item.garment} • {item.gsm} GSM • {item.aesthetic}
                </p>
              </div>
              <Link
                href={`/customize?clone=${encodeURIComponent(item.slug)}&college=${encodeURIComponent(item.college_id)}&garment=${item.garment}&gsm=${item.gsm}&fit=${item.fit}&color=${encodeURIComponent(item.color_name)}&hex=${encodeURIComponent(item.color_hex)}`}
                className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-mono uppercase tracking-wider elevated-surface hover:opacity-90"
              >
                <Palette className="h-3.5 w-3.5" />
                Clone into Studio
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ACT 4: BULK TIER & GST TRANSPARENCY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="p-8 elevated-surface space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
                Act 04 • Server-Locked Bulk Pricing
              </div>
              <h2 className="text-3xl font-serif font-semibold">Volume Tiers &amp; Deterministic GST Slabs</h2>
            </div>
            <Link
              href="/cart"
              className="px-5 py-2.5 text-xs font-semibold uppercase tracking-widest"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
            >
              Open Bulk Cart &amp; CSV Matrix
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              { tier: "1–9 Units", disc: "0% Tier", note: "Individual / sample runs" },
              { tier: "10–24 Units", disc: "8% Off", note: "Free Campus Hub delivery" },
              { tier: "25–49 Units", disc: "15% Off", note: "Club & hostel batches" },
              { tier: "50+ Units", disc: "22% Off", note: "Fest & full-batch drops" },
            ].map((t) => (
              <div key={t.tier} className="p-4 card-surface space-y-1">
                <div className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>{t.tier}</div>
                <div className="text-2xl font-serif font-semibold">{t.disc}</div>
                <div className="text-xs" style={{ color: "var(--text-secondary)" }}>{t.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACT 5: UNIVERSAL COLLEGE DIRECTORY SPOTLIGHT */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2 items-center">
          <div className="space-y-4">
            <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
              Act 05 • Universal College Directory
            </div>
            <h2 className="text-3xl font-serif font-semibold">
              Parent-Child Campus Hierarchies &amp; Instant Onboarding
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Powered by PostgreSQL <code className="font-mono">pg_trgm</code> fuzzy &amp; alias search. Browse DU constituent colleges (SRCC, Hindu, Miranda House, St. Stephen&apos;s, LSR), IITs, NITs, IIM Kozhikode, UWA Perth, or submit your own college.
            </p>
            <Link href="/colleges" className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-widest card-surface">
              <Building2 className="h-4 w-4" />
              Browse &amp; Add Colleges
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            {["DU → SRCC / Hindu / LSR", "IIT Bombay & IIT Delhi", "IIM Kozhikode", "UWA Perth (Export Lane)"].map((c) => (
              <div key={c} className="p-4 card-surface flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{c}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACT 6: START-TO-CAMPUS-DELIVERY JOURNEY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="p-8 card-surface space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
                Act 06 • End-to-End Tracker
              </div>
              <h2 className="text-3xl font-serif font-semibold">Start-to-Campus-Delivery Accountability</h2>
            </div>
            <Link href="/orders/ord_demo_101/track" className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider hover:underline">
              <Truck className="h-4 w-4" />
              Inspect Live Demo Tracker
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-[11px] font-mono">
            {[
              "1. Order Placed",
              "2. Proof Locked",
              "3. Blank Sourced",
              "4. Print/Embroidery",
              "5. QC Pass Photo",
              "6. Dispatched",
              "7. Gate Arrival",
              "8. OTP/QR Handover",
            ].map((step) => (
              <div key={step} className="p-3 elevated-surface text-center">
                {step}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACT 7: IP, PRINT-READY SEPARATION & DPDP */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Layers,
              title: "Print-Master Separation",
              desc: "Public lookbook plates stay watermarked on CDN; 300+ DPI PNG, SVG, and DST embroidery files live behind signed URLs.",
            },
            {
              icon: Shield,
              title: "Instant IP Takedown & Audit",
              desc: "Admin kill-switch removes unverified crests immediately with immutable takedown_audit_log records.",
            },
            {
              icon: CheckCircle2,
              title: "DPDP Privacy & Credit Notes",
              desc: "Versioned consent logs, PII-redacted Pino logs, idempotent Razorpay/Stripe webhooks, and credit-note ledger entries.",
            },
          ].map((p) => (
            <div key={p.title} className="p-6 card-surface space-y-2">
              <p.icon className="h-5 w-5" style={{ color: "var(--accent-gold)" }} />
              <h3 className="font-serif text-lg font-semibold">{p.title}</h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ACT 8: FINAL CONVERSION CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div
          className="p-12 text-center space-y-4"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
        >
          <h2 className="text-3xl sm:text-5xl font-serif font-semibold">Launch Your Campus Capsule</h2>
          <p className="mx-auto max-w-xl text-sm opacity-90">
            Configure 3D UV placement, import your bulk size-color matrix, and lock server-verified GST pricing.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/customize"
              className="bg-white px-6 py-3 text-xs font-semibold uppercase tracking-widest text-zinc-900"
            >
              Open 3D Studio
            </Link>
            <Link
              href="/cart"
              className="border border-white/40 px-6 py-3 text-xs font-semibold uppercase tracking-widest"
            >
              Go to Bulk Cart
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
