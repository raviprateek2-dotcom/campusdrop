"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, CheckCircle2, Layers, Shield, Truck, Building2, Palette, Sparkles, Package } from "lucide-react";
import { GarmentStageClient } from "@/components/three/GarmentStageClient";
import type { LightingMood } from "@/components/three/GarmentRig3D";
import { CollegeLogo } from "@/components/CollegeLogo";
import { CampusCrestMarquee } from "@/components/CampusCrestMarquee";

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

const CAMPUS_CHAPTERS = [
  {
    id: "library",
    label: "2 AM Library",
    eyebrow: "CHAPTER 01 • MID-SEM COMFORT ARMOR",
    headline: "Built for 2 AM Filter Coffee & All-Nighters.",
    subcopy: "420 GSM brushed fleece that feels like armor during exam week—heavy drop-shoulder drape, zero pilling, and a quiet tonal crest.",
    campusKey: "iitb",
    collegeId: "col_iitb",
    collegeName: "IIT Bombay",
    hex: "#14161B",
    chest: "POWAI 02:00 AM",
    back: "HOSTEL 4 • EST. 1958",
    mood: "Studio" as LightingMood,
    garment: "HOODIE" as const,
  },
  {
    id: "convocation",
    label: "Convocation Gold",
    eyebrow: "CHAPTER 02 • THE FINAL WALK",
    headline: "Four Years End. Keep the Feeling Forever.",
    subcopy: "Serialized Class of '26 heirloom hoodies with antique gold bullion embroidery, inner-hem memory patches, and keepsake boxes.",
    campusKey: "uwa",
    collegeId: "col_uwa",
    collegeName: "UWA Perth",
    hex: "#003087",
    chest: "CRAWLEY HERITAGE",
    back: "CLASS OF '26",
    mood: "Golden Hour" as LightingMood,
    garment: "HOODIE" as const,
  },
  {
    id: "fest",
    label: "Fest Mainstage",
    eyebrow: "CHAPTER 03 • SQUAD & COMMITTEE DROPS",
    headline: "Own the Amphitheatre. Lock Your Batch Drop.",
    subcopy: "240 GSM boxy tees engineered for cultural fests—front/back puff ink, 25+ squad tier discounts, and instant campus-gate handover.",
    campusKey: "iimk",
    collegeId: "col_iimk",
    collegeName: "IIM Kozhikode",
    hex: "#4A1822",
    chest: "HILLTOP FEST",
    back: "KAMPUS CLUB '26",
    mood: "Runway" as LightingMood,
    garment: "SWEATSHIRT" as const,
  },
  {
    id: "varsity",
    label: "Day One Varsity",
    eyebrow: "CHAPTER 04 • FRESHERS & ORIENTATION",
    headline: "Your First Week on Campus, Tailored.",
    subcopy: "Walk through the historic red-brick gates wearing verified institutional crests, breathable 240 GSM cotton, and true boxy fits.",
    campusKey: "srcc",
    collegeId: "col_srcc",
    collegeName: "SRCC • DU",
    hex: "#7F1D1D",
    chest: "NORTH CAMPUS",
    back: "EST. 1926",
    mood: "Studio" as LightingMood,
    garment: "TEE" as const,
  },
] as const;

export default function HomePage() {
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [chapterIdx, setChapterIdx] = useState(0);

  useEffect(() => {
    fetch("/api/gallery")
      .then((r) => r.json())
      .then((d: { items?: GalleryItem[] }) => setGallery((d.items ?? []).slice(0, 4)))
      .catch(() => setGallery([]));
  }, []);

  const chapter = CAMPUS_CHAPTERS[chapterIdx];

  return (
    <div className="space-y-20 pb-12" data-campus={chapter.campusKey}>
      {/* ACT 1: INTERACTIVE CAMPUS CHAPTER HERO + 3D STAGE */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-14">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-widest mr-2" style={{ color: "var(--text-secondary)" }}>
            Choose Your Campus Chapter:
          </span>
          {CAMPUS_CHAPTERS.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setChapterIdx(idx)}
              className={`px-3.5 py-1.5 text-xs font-mono transition-all border ${
                chapterIdx === idx ? "font-bold scale-[1.03]" : "card-surface opacity-75 hover:opacity-100"
              }`}
              style={
                chapterIdx === idx
                  ? { backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)", borderColor: "var(--accent-primary)" }
                  : { borderColor: "var(--border-subtle)" }
              }
            >
              {ch.label}
            </button>
          ))}
        </div>

        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={chapter.id}
                initial={{ opacity: 0.85, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0.85, y: -6 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="inline-flex items-center gap-2.5 px-3 py-1.5 elevated-surface">
                  <CollegeLogo collegeKey={chapter.collegeId} shortName={chapter.collegeName} size={26} />
                  <span className="text-[11px] font-mono uppercase tracking-[0.16em]" style={{ color: "var(--text-secondary)" }}>
                    {chapter.eyebrow}
                  </span>
                </div>

                <h1 className="text-4xl sm:text-6xl font-serif font-semibold tracking-tight leading-[1.03]">
                  {chapter.headline}
                </h1>

                <p className="text-base sm:text-lg max-w-xl leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {chapter.subcopy}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href={`/customize?college=${encodeURIComponent(chapter.collegeId)}&garment=${chapter.garment}`}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-widest hover:scale-[1.02] transition-transform"
                style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
              >
                <Sparkles className="h-4 w-4" />
                Enter 3D Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/gallery"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-widest card-surface hover:scale-[1.02] transition-transform"
              >
                Explore Lookbook
              </Link>
              <Link
                href="/drop/iitb-powai-420-hoodie"
                className="inline-flex items-center gap-2 px-5 py-3.5 text-xs font-mono uppercase tracking-wider elevated-surface"
              >
                Live Drop (21/25 MOQ)
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <motion.div
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="card-surface p-5 space-y-4 shadow-lg"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-[11px] font-mono uppercase tracking-wider" style={{ borderColor: "var(--border-subtle)" }}>
                <span className="inline-flex items-center gap-2">
                  <CollegeLogo collegeKey={chapter.collegeId} shortName={chapter.collegeName} size={22} />
                  3D Atelier • {chapter.collegeName}
                </span>
                <span className="px-2 py-0.5 elevated-surface">{chapter.mood} Lighting</span>
              </div>

              <div className="h-80 w-full elevated-surface">
                <GarmentStageClient
                  garment={chapter.garment}
                  fit="OVERSIZED_BOXY"
                  colorHex={chapter.hex}
                  frontChest={chapter.chest}
                  backPrint={chapter.back}
                  collegeLabel={chapter.collegeName}
                  mood={chapter.mood}
                  autoRotate
                />
              </div>

              <div className="flex items-center justify-between text-xs font-mono pt-1">
                <span style={{ color: "var(--text-secondary)" }}>
                  Drag to rotate • UV Safe-Zone Projected
                </span>
                <Link href={`/customize?college=${encodeURIComponent(chapter.collegeId)}`} className="underline font-bold">
                  Customize This Rig →
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* KINETIC COLLEGE CREST MARQUEE */}
      <CampusCrestMarquee />

      {/* ACT 2: EMOTIONAL CHAPTERS & FABRIC ARMOR */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 space-y-2">
          <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
            Act 02 • Built for Every Campus Milestone
          </div>
          <h2 className="text-3xl font-serif font-semibold">From Orientation Week to Convocation Day.</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            {
              title: "220–240 GSM Combed Jersey",
              tag: "HSN 6109 • Fests & Everyday",
              desc: "Bio-washed 100% ring-spun cotton with high-rib collar memory—made for humid fest nights and red-brick quad walks.",
            },
            {
              title: "350–420 GSM Loopback & Fleece",
              tag: "HSN 6110 • 2 AM Library Armor",
              desc: "Drop-shoulder boxy silhouettes, double-lined hoods, and zero-pilling Tirupur mill-certified fleece that lasts past graduation.",
            },
            {
              title: "Serialized Keepsake Ritual",
              tag: "Batch Tag • Memory Card • Gate-Pass",
              desc: "Every drop arrives with a numbered batch tag (#014/150), secret inner-hem stitch, and Campus Memory Polaroid card.",
            },
          ].map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              whileHover={{ y: -4 }}
              className="p-6 card-surface space-y-2"
            >
              <div className="text-xs font-mono" style={{ color: "var(--accent-gold)" }}>{item.tag}</div>
              <h3 className="text-xl font-serif font-semibold">{item.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ACT 3: NANO BANANA LOOKBOOK PREVIEW STRIP WITH COLLEGE CRESTS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 border-t pt-12" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
              Act 03 • Curated Campus Lookbook
            </div>
            <h2 className="text-3xl font-serif font-semibold">Steal Proven Campus Fits</h2>
          </div>
          <Link href="/gallery" className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider hover:underline">
            View Full Lookbook
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {gallery.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              whileHover={{ y: -5 }}
              className="p-4 card-surface flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono mb-2.5 uppercase gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <CollegeLogo collegeKey={item.college_id} shortName={item.college_short_name} size={22} />
                    {item.college_short_name}
                  </span>
                  <span
                    className="px-2 py-0.5 shrink-0"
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
                className="inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-mono uppercase tracking-wider elevated-surface hover:opacity-90"
              >
                <Palette className="h-3.5 w-3.5" />
                Steal This Fit
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ACT 4: BULK TIER & UNBOXING RITUAL */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="p-8 elevated-surface space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.2em]" style={{ color: "var(--text-secondary)" }}>
                Act 04 • Squad &amp; Batch Economics
              </div>
              <h2 className="text-3xl font-serif font-semibold">Volume Tiers, Keepsake Box &amp; GST Slabs</h2>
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
              { tier: "1–9 Units", disc: "0% Tier", note: "Individual / Keepsake Box" },
              { tier: "10–24 Units", disc: "8% Off", note: "Free Campus Hub delivery" },
              { tier: "25–49 Units", disc: "15% Off", note: "Hostel & Committee batches" },
              { tier: "50+ Units", disc: "22% Off", note: "Fest & Graduating Class drops" },
            ].map((t) => (
              <div key={t.tier} className="p-4 card-surface space-y-1">
                <div className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>{t.tier}</div>
                <div className="text-2xl font-serif font-semibold">{t.disc}</div>
                <div className="text-xs flex items-center gap-1.5" style={{ color: "var(--text-secondary)" }}>
                  <Package className="h-3.5 w-3.5 shrink-0" />
                  {t.note}
                </div>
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
              Act 05 • Universal College Atlas
            </div>
            <h2 className="text-3xl font-serif font-semibold">
              Every Campus Has Its Own Crest, Shrine &amp; Memory Wall
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Explore DU constituent colleges (SRCC, Hindu, Miranda House, St. Stephen&apos;s, LSR), IITs, NITs, IIM Kozhikode, NLSIU, and UWA Perth—or onboard your own campus in seconds.
            </p>
            <Link href="/colleges" className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-widest card-surface">
              <Building2 className="h-4 w-4" />
              Browse College Atlas
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            {[
              { key: "col_srcc", label: "DU → SRCC / Hindu / LSR" },
              { key: "col_iitb", label: "IIT Bombay & IIT Delhi" },
              { key: "col_iimk", label: "IIM Kozhikode" },
              { key: "col_uwa", label: "UWA Perth (Global)" },
            ].map((c) => (
              <div key={c.key} className="p-4 card-surface flex items-center gap-2.5">
                <CollegeLogo collegeKey={c.key} shortName={c.label} size={28} />
                <span>{c.label}</span>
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
              <h2 className="text-3xl font-serif font-semibold">Start-to-Campus-Gate Accountability</h2>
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
          <h2 className="text-3xl sm:text-5xl font-serif font-semibold">Make Your Batch Unforgettable</h2>
          <p className="mx-auto max-w-xl text-sm opacity-90">
            Choose your campus chapter, personalize your secret zone, and lock server-verified GST pricing in under 3 minutes.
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
