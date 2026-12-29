"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, ShoppingBag, Upload } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { GarmentStageClient } from "@/components/three/GarmentStageClient";
import type { LightingMood } from "@/components/three/GarmentRig3D";

const SWATCHES = [
  { name: "Obsidian Charcoal", hex: "#18181B" },
  { name: "Bone Ecru", hex: "#F5F2EB" },
  { name: "Midnight Navy", hex: "#0F172A" },
  { name: "Forest Pine", hex: "#14332B" },
  { name: "Terracotta Clay", hex: "#9A3412" },
  { name: "Sandstone", hex: "#D6CFC2" },
];

const EMOTION_PRESETS = [
  { name: "Quiet Library", mood: "Studio" as LightingMood, swatchIdx: 1, chest: "READING ROOM '26" },
  { name: "Varsity Tunnel", mood: "Runway" as LightingMood, swatchIdx: 0, chest: "VARSITY ARCHIVE" },
  { name: "Midnight Mess", mood: "Golden Hour" as LightingMood, swatchIdx: 2, chest: "02:00 AM CANTEEN" },
  { name: "Convocation Gold", mood: "Golden Hour" as LightingMood, swatchIdx: 3, chest: "CONVOCATION '26" },
];

const DEPARTMENT_PRESETS = [
  { code: "CS", label: "Computer Science", back: "DEPT OF CSE • '26" },
  { code: "FIN", label: "Finance & Markets", back: "FINANCE GUILD • '26" },
  { code: "ECON", label: "Economics", back: "ECON SOCIETY • '26" },
  { code: "LAW", label: "Law & Policy", back: "MOOT COURT • '26" },
  { code: "DES", label: "Design Studio", back: "DESIGN ATELIER • '26" },
];

export default function CustomizePage() {
  const { refreshCart, setCartOpen, user } = useApp();
  const router = useRouter();
  const [collegeId, setCollegeId] = useState("col_iitb");
  const [collegeName, setCollegeName] = useState("IIT Bombay");
  const [garment, setGarment] = useState<"HOODIE" | "TEE" | "POLO" | "SWEATSHIRT">("HOODIE");
  const [gsm, setGsm] = useState(420);
  const [fit, setFit] = useState<"OVERSIZED_BOXY" | "REGULAR_UNISEX" | "FITTED_WOMENS">("OVERSIZED_BOXY");
  const [color, setColor] = useState(SWATCHES[0]);
  const [size, setSize] = useState<"XS" | "S" | "M" | "L" | "XL" | "XXL">("L");
  const [quantity, setQuantity] = useState(1);
  const [frontChest, setFrontChest] = useState("POWAI '26 CREST");
  const [backPrint, setBackPrint] = useState("EST. 1958");
  const [nickname, setNickname] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [secretZone, setSecretZone] = useState("Inner-Hem Memory Patch");
  const [fulfillmentLeg, setFulfillmentLeg] = useState<"BULK_CAMPUS_DROP" | "INDIVIDUAL_COURIER">("BULK_CAMPUS_DROP");
  const [mood, setMood] = useState<LightingMood>("Studio");
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const c = sp.get("college");
    const g = sp.get("garment") as typeof garment | null;
    const gs = sp.get("gsm");
    const f = sp.get("fit") as typeof fit | null;
    const cn = sp.get("color");
    const ch = sp.get("hex");
    if (c) setCollegeId(c);
    if (g && ["HOODIE", "TEE", "POLO", "SWEATSHIRT"].includes(g)) setGarment(g);
    if (gs && !Number.isNaN(Number(gs))) setGsm(Number(gs));
    if (f && ["OVERSIZED_BOXY", "REGULAR_UNISEX", "FITTED_WOMENS"].includes(f)) setFit(f);
    if (cn && ch) setColor({ name: cn, hex: ch });
  }, []);

  const handleTestUpload = async () => {
    setUploadStatus(null);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="${color.hex}"/></svg>`;
    const base64 = btoa(svg);
    const res = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: "crest.svg",
        mimeType: "image/svg+xml",
        base64Content: base64,
        zone: "FRONT_CHEST",
      }),
    });
    if (res.status === 401) {
      setUploadStatus("Sign in first (top-right role selector) to upload custom crest vectors.");
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as { designId: string };
      setUploadStatus(`Vector verified & separated into print-master bundle (${data.designId}).`);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: [
            {
              collegeId,
              collegeName,
              garment,
              gsm,
              fit,
              colorName: color.name,
              colorHex: color.hex,
              size,
              quantity,
              zoneArtwork: { frontChest, backPrint },
              nickname: nickname || undefined,
              rollNumber: rollNumber || undefined,
              fulfillmentLeg,
            },
          ],
        }),
      });
      if (res.ok) {
        await refreshCart();
        setCartOpen(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="sticky top-24 p-6 card-surface space-y-4">
          <div className="flex items-center justify-between text-xs font-mono">
            <span>3D GARMENT STUDIO</span>
            <span>{gsm} GSM • {fit}</span>
          </div>
          <div className="flex gap-1 text-[10px] font-mono">
            {(["Studio", "Golden Hour", "Runway"] as LightingMood[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMood(m)}
                className={`px-2.5 py-1 border ${mood === m ? "font-bold" : "opacity-65"}`}
                style={{ borderColor: "var(--border-subtle)" }}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="h-80 w-full elevated-surface">
            <GarmentStageClient
              garment={garment}
              fit={fit}
              colorHex={color.hex}
              frontChest={frontChest}
              backPrint={backPrint}
              nickname={nickname}
              rollNumber={rollNumber}
              collegeLabel={collegeName}
              mood={mood}
              autoRotate={false}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
            <span>Swatch: {color.name}</span>
            <span>HSN {garment === "TEE" || garment === "POLO" ? "6109" : "6110"}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleAdd} className="lg:col-span-7 space-y-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6" style={{ color: "var(--accent-primary)" }} />
            Campus Merch Customizer
          </h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Configure cloth GSM, fit, Emotion Presets, Secret Zones, and split fulfillment leg.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold">Emotion Presets</div>
          <div className="flex flex-wrap gap-2">
            {EMOTION_PRESETS.map((ep) => (
              <button
                key={ep.name}
                type="button"
                onClick={() => {
                  setMood(ep.mood);
                  setColor(SWATCHES[ep.swatchIdx]);
                  setFrontChest(ep.chest);
                }}
                className="px-3 py-1.5 text-xs font-mono card-surface hover:opacity-80"
              >
                {ep.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold">Department &amp; Specialization Micro-Drops</div>
          <div className="flex flex-wrap gap-2">
            {DEPARTMENT_PRESETS.map((dp) => (
              <button
                key={dp.code}
                type="button"
                onClick={() => setBackPrint(dp.back)}
                className="px-3 py-1.5 text-xs font-mono elevated-surface hover:opacity-80"
              >
                {dp.code} • {dp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-bold">
            <span>College / Institution</span>
            <select
              value={collegeId}
              onChange={(e) => {
                setCollegeId(e.target.value);
                setCollegeName(e.target.options[e.target.selectedIndex].text);
              }}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            >
              <option value="col_iitb">IIT Bombay</option>
              <option value="col_srcc">Shri Ram College of Commerce (SRCC)</option>
              <option value="col_iimk">IIM Kozhikode</option>
              <option value="col_nitt">NIT Tiruchirappalli</option>
              <option value="col_uwa">University of Western Australia (UWA)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-bold">
            <span>Garment Silhouette</span>
            <select
              value={garment}
              onChange={(e) => {
                const g = e.target.value as typeof garment;
                setGarment(g);
                setGsm(g === "TEE" || g === "POLO" ? 240 : 420);
              }}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            >
              <option value="HOODIE">Hoodie (350–420 GSM)</option>
              <option value="SWEATSHIRT">Sweatshirt (350 GSM)</option>
              <option value="TEE">Tee (220–240 GSM)</option>
              <option value="POLO">Polo (240 GSM)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-bold">
            <span>Fabric GSM</span>
            <select
              value={gsm}
              onChange={(e) => setGsm(Number(e.target.value))}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            >
              <option value={220}>220 GSM Combed Jersey</option>
              <option value={240}>240 GSM Heavy Jersey / Pique</option>
              <option value={350}>350 GSM Loopback Terry</option>
              <option value={420}>420 GSM Brushed Fleece</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-bold">
            <span>Fit Profile</span>
            <select
              value={fit}
              onChange={(e) => setFit(e.target.value as typeof fit)}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            >
              <option value="OVERSIZED_BOXY">Oversized Boxy</option>
              <option value="REGULAR_UNISEX">Regular Unisex</option>
              <option value="FITTED_WOMENS">Fitted Women&apos;s</option>
            </select>
          </label>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold">Garment Color Swatch</div>
          <div className="flex flex-wrap gap-2">
            {SWATCHES.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => setColor(s)}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold card-surface ${
                  color.name === s.name ? "ring-2 ring-offset-1" : ""
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full border" style={{ backgroundColor: s.hex }} />
                {s.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold">Department &amp; Specialization Micro-Drops</div>
          <div className="flex flex-wrap gap-2">
            {DEPARTMENT_PRESETS.map((dp) => (
              <button
                key={dp.code}
                type="button"
                onClick={() => setBackPrint(dp.back)}
                className="px-3 py-1.5 text-xs font-mono elevated-surface hover:opacity-80"
              >
                {dp.code} • {dp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-bold">
            <span>Front Chest Zone Text</span>
            <input
              value={frontChest}
              onChange={(e) => setFrontChest(e.target.value)}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            />
          </label>
          <label className="space-y-1 text-xs font-bold">
            <span>Back Print Zone Text</span>
            <input
              value={backPrint}
              onChange={(e) => setBackPrint(e.target.value)}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            />
          </label>
          <label className="space-y-1 text-xs font-bold">
            <span>Optional Nickname (+₹120)</span>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. Aarav"
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            />
          </label>
          <label className="space-y-1 text-xs font-bold">
            <span>Optional Roll Number</span>
            <input
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="e.g. 24BTECH019"
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            />
          </label>
          <label className="sm:col-span-2 space-y-1 text-xs font-bold">
            <span>Secret Zone Stitch</span>
            <select
              value={secretZone}
              onChange={(e) => setSecretZone(e.target.value)}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            >
              <option value="Inner-Hem Memory Patch">Inner-Hem Memory Patch</option>
              <option value="Under-Collar Whisper">Under-Collar Whisper</option>
              <option value="Left Cuff Monogram">Left Cuff Monogram</option>
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-bold">
            <span>Size</span>
            <select
              value={size}
              onChange={(e) => setSize(e.target.value as typeof size)}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            >
              {["XS", "S", "M", "L", "XL", "XXL"].map((sz) => (
                <option key={sz} value={sz}>{sz}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-bold">
            <span>Quantity</span>
            <input
              type="number"
              min={1}
              max={500}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            />
          </label>

          <label className="space-y-1 text-xs font-bold">
            <span>Fulfillment Leg</span>
            <select
              value={fulfillmentLeg}
              onChange={(e) => setFulfillmentLeg(e.target.value as typeof fulfillmentLeg)}
              className="w-full rounded-md px-3 py-2 text-sm card-surface"
            >
              <option value="BULK_CAMPUS_DROP">Bulk Campus Drop</option>
              <option value="INDIVIDUAL_COURIER">Individual Courier</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void handleTestUpload()}
            className="inline-flex items-center gap-1.5 rounded-md px-4 py-2.5 text-xs font-bold card-surface"
          >
            <Upload className="h-4 w-4" />
            Validate Vector Crest ({user ? "Signed In" : "Demo"})
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-md px-6 py-2.5 text-sm font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            <ShoppingBag className="h-4 w-4" />
            {submitting ? "Adding..." : "Add to Bulk Cart"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/cart")}
            className="text-xs font-bold underline"
          >
            Go to Matrix Cart →
          </button>
        </div>

        {uploadStatus && <p className="text-xs font-medium">{uploadStatus}</p>}
      </form>
    </div>
  );
}
