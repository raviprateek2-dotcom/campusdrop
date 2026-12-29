"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  Shield,
  Sparkles,
  Truck,
  Building2,
  Palette,
} from "lucide-react";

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

export default function HomePage() {
  const [gallery, setGallery] = useState<GalleryItem[]>([]);

  useEffect(() => {
    fetch("/api/gallery")
      .then((r) => r.json())
      .then((d: { items?: GalleryItem[] }) => setGallery((d.items ?? []).slice(0, 4)))
      .catch(() => setGallery([]));
  }, []);

  return (
    <div className="space-y-24 pb-12">
      {/* ACT 1: HERO & PRIMARY CONVERSION */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-20">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="grid gap-10 lg:grid-cols-12 lg:items-center"
        >
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider elevated-surface">
              <Sparkles className="h-3.5 w-3.5" />
              Season &apos;26 • 240–420 GSM Heavyweight Campus Drops
            </span>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.05]">
              Campus Merch, Engineered Like Streetwear.
            </h1>
            <p className="text-base sm:text-lg max-w-2xl leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              From IIT Bombay &amp; SRCC to IIM Kozhikode &amp; UWA Perth—design custom hoodies and boxy tees, unlock 50+ bulk tiers with deterministic India GST &amp; export lanes, and track every batch to your campus gate.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/customize"
                className="inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-bold"
                style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
              >
                Open Customizer
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/gallery"
                className="inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-bold card-surface"
              >
                Explore Campus Gallery
              </Link>
              <Link
                href="/drop/iitb-powai-420-hoodie"
                className="inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold elevated-surface"
              >
                Live IITB Drop (21/25 MOQ)
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl p-6 card-surface shadow-lg space-y-4">
              <div className="flex items-center justify-between text-xs font-mono">
                <span>FEATURED DROP • OFFICIAL MOU</span>
                <span className="rounded px-2 py-0.5 font-bold" style={{ backgroundColor: "var(--badge-mou-bg)", color: "var(--badge-mou-fg)" }}>
                  420 GSM FLEECE
                </span>
              </div>
              <img
                src="/api/storage/public/iitb-hoodie-preview.svg"
                alt="IIT Bombay Powai Archive 420 GSM Hoodie Preview"
                className="w-full h-72 object-contain rounded-xl elevated-surface p-3"
              />
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold">Powai Heritage 420 GSM Boxy Hoodie</div>
                  <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    HSN 6110 • 5% GST (&le; ₹2,500) • Split Campus + Courier
                  </div>
                </div>
                <Link
                  href="/drop/iitb-powai-420-hoodie"
                  className="rounded-md px-3 py-1.5 text-xs font-bold"
                  style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
                >
                  Join Drop
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ACT 2: FABRIC & CRAFT PROOF */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
            Act 02 • Mill-Direct GSM &amp; Fit Architecture
          </div>
          <h2 className="text-2xl sm:text-3xl font-black">No Thin Promo Blanks. Ever.</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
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
            <div key={item.title} className="rounded-xl p-6 card-surface space-y-2">
              <div className="text-xs font-mono" style={{ color: "var(--accent-primary)" }}>{item.tag}</div>
              <h3 className="text-lg font-bold">{item.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ACT 3: CURATED CAMPUS GALLERY PREVIEW STRIP */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
              Act 03 • Campus Gallery
            </div>
            <h2 className="text-2xl sm:text-3xl font-black">Clone Proven Campus Drops</h2>
          </div>
          <Link href="/gallery" className="inline-flex items-center gap-1 text-sm font-bold hover:underline">
            View Full Gallery
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {gallery.map((item) => (
            <div key={item.id} className="rounded-xl p-4 card-surface flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold mb-2">
                  <span>{item.college_short_name}</span>
                  <span
                    className="rounded px-2 py-0.5"
                    style={{
                      backgroundColor: item.mou_badge === "OFFICIAL_MOU" ? "var(--badge-mou-bg)" : "var(--bg-elevated)",
                      color: item.mou_badge === "OFFICIAL_MOU" ? "var(--badge-mou-fg)" : "var(--text-primary)",
                    }}
                  >
                    {item.mou_badge === "OFFICIAL_MOU" ? "Official MOU" : "Campus-Inspired"}
                  </span>
                </div>
                <img
                  src={item.preview_url}
                  alt={item.title}
                  className="w-full h-44 object-contain rounded-lg elevated-surface p-2 mb-3"
                />
                <h3 className="font-bold text-sm">{item.title}</h3>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  {item.garment} • {item.gsm} GSM • {item.aesthetic}
                </p>
              </div>
              <Link
                href={`/customize?clone=${encodeURIComponent(item.slug)}&college=${encodeURIComponent(item.college_id)}&garment=${item.garment}&gsm=${item.gsm}&fit=${item.fit}&color=${encodeURIComponent(item.color_name)}&hex=${encodeURIComponent(item.color_hex)}`}
                className="inline-flex items-center justify-center gap-1 rounded-md py-2 text-xs font-bold elevated-surface hover:opacity-90"
              >
                <Palette className="h-3.5 w-3.5" />
                Clone into Customizer
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ACT 4: BULK TIER & GST TRANSPARENCY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-2xl p-8 elevated-surface space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
                Act 04 • Server-Locked Bulk Pricing
              </div>
              <h2 className="text-2xl sm:text-3xl font-black">Transparent Volume Tiers &amp; GST Slabs</h2>
            </div>
            <Link
              href="/cart"
              className="rounded-md px-4 py-2 text-xs font-bold"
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
              <div key={t.tier} className="rounded-xl p-4 card-surface space-y-1">
                <div className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>{t.tier}</div>
                <div className="text-2xl font-black">{t.disc}</div>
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
            <div className="text-xs font-mono uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
              Act 05 • Universal College Directory
            </div>
            <h2 className="text-2xl sm:text-3xl font-black">
              Every Campus, Parent-Child Hierarchies &amp; Instant Onboarding
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Powered by PostgreSQL <code className="font-mono">pg_trgm</code> fuzzy &amp; alias search. Browse DU constituent colleges (SRCC, Hindu, Miranda House, St. Stephen&apos;s, LSR), IITs, NITs, IIM Kozhikode, UWA Perth, or submit your own college in seconds.
            </p>
            <Link href="/colleges" className="inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold card-surface">
              <Building2 className="h-4 w-4" />
              Browse &amp; Add Colleges
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
            {["DU → SRCC / Hindu / LSR", "IIT Bombay & IIT Delhi", "IIM Kozhikode", "UWA Perth (Export Lane)"].map((c) => (
              <div key={c} className="rounded-lg p-4 card-surface flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{c}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACT 6: START-TO-CAMPUS-DELIVERY JOURNEY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-2xl p-8 card-surface space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
                Act 06 • End-to-End Tracker
              </div>
              <h2 className="text-2xl sm:text-3xl font-black">Start-to-Campus-Delivery Accountability</h2>
            </div>
            <Link href="/orders/ord_demo_101/track" className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline">
              <Truck className="h-4 w-4" />
              Inspect Live Demo Tracker
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-[11px] font-semibold">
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
              <div key={step} className="rounded-lg p-3 elevated-surface text-center">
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
              desc: "Public previews stay watermarked on CDN; 300+ DPI PNG, SVG, and DST embroidery files live behind signed URLs.",
            },
            {
              icon: Shield,
              title: "Instant IP Takedown & Audit",
              desc: "Admin kill-switch removes unverified crests immediately with immutable takedown_audit_log records.",
            },
            {
              icon: CheckCircle2,
              title: "DPDP Privacy & Ledger Safety",
              desc: "Consent-logged alerts, PII-redacted Pino logs, idempotent Razorpay/Stripe webhooks, and user data export/delete.",
            },
          ].map((p) => (
            <div key={p.title} className="rounded-xl p-6 card-surface space-y-2">
              <p.icon className="h-5 w-5" style={{ color: "var(--accent-primary)" }} />
              <h3 className="font-bold">{p.title}</h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ACT 8: FINAL CONVERSION CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div
          className="rounded-2xl p-10 text-center space-y-4"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
        >
          <h2 className="text-3xl sm:text-4xl font-black">Ready to Launch Your Campus Drop?</h2>
          <p className="mx-auto max-w-xl text-sm opacity-90">
            Configure your fabric GSM, upload your crest, enter a bulk size-color matrix, and lock server-verified GST pricing in under 3 minutes.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/customize"
              className="rounded-md bg-white px-5 py-2.5 text-sm font-bold text-zinc-900"
            >
              Start Customizing
            </Link>
            <Link
              href="/cart"
              className="rounded-md border border-white/40 px-5 py-2.5 text-sm font-bold"
            >
              Go to Bulk Cart
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
