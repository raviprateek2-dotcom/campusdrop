"use client";

import React, { useState, useRef } from "react";
import { MapPin, Volume2, VolumeX, Flag, Sparkles, BookOpen, Clock } from "lucide-react";

interface MemoryItem {
  id: string;
  author_name: string;
  batch_year: string;
  era: string;
  body: string;
}

const ERAS = ["Orientation", "Mid-Sems", "Fest", "Convocation"] as const;

const ERA_NOTES: Record<(typeof ERAS)[number], string> = {
  Orientation: "Freshman lawn walks, hostel keys, and first campus crest unboxing.",
  "Mid-Sems": "2 AM library desks, filter coffee, and 420 GSM fleece over tired shoulders.",
  Fest: "Amphitheatre floodlights, backstage wristbands, and batch-numbered tees.",
  Convocation: "Robes over heritage embroidery—keepsake archives locked for decades.",
};

export function CollegeShrineClient({
  slug,
  shortName,
  city,
  countryCode,
  initialMemories,
}: {
  slug: string;
  shortName: string;
  city: string;
  countryCode: string;
  initialMemories: MemoryItem[];
}) {
  const [eraIdx, setEraIdx] = useState(0);
  const [tab, setTab] = useState<"pins" | "lexicon" | "capsule">("pins");
  const [soundOn, setSoundOn] = useState(false);
  const [memories, setMemories] = useState<MemoryItem[]>(initialMemories);
  const [authorName, setAuthorName] = useState("");
  const [batchYear, setBatchYear] = useState("2026");
  const [body, setBody] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const activeEra = ERAS[eraIdx];

  const toggleSound = () => {
    if (!soundOn) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 220;
        gain.gain.value = 0.015;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        audioCtxRef.current = ctx;
        setSoundOn(true);
      } catch {
        setSoundOn(false);
      }
    } else {
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
      setSoundOn(false);
    }
  };

  const handlePostMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const res = await fetch(`/api/colleges/${encodeURIComponent(slug)}/memories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE",
        authorName,
        batchYear,
        era: activeEra,
        body,
      }),
    });
    const out = (await res.json()) as { ok?: boolean; id?: string; error?: string };
    if (res.ok && out.id) {
      setMemories([
        { id: out.id, author_name: authorName, batch_year: batchYear, era: activeEra, body },
        ...memories,
      ]);
      setAuthorName("");
      setBody("");
      setStatusMsg("Memory published to the campus wall.");
    } else {
      setStatusMsg(out.error ?? "Could not post memory");
    }
  };

  const handleReport = async (memoryId: string) => {
    await fetch(`/api/colleges/${encodeURIComponent(slug)}/memories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REPORT", memoryId }),
    });
    setStatusMsg("Memory flagged for moderator review.");
  };

  return (
    <div className="space-y-12">
      {/* Era Scrubber & Ambient Sound Capsule */}
      <div className="card-surface p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4" style={{ borderColor: "var(--border-subtle)" }}>
          <div>
            <div className="text-xs font-mono uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
              Campus Nostalgia Scrubber • {city}, {countryCode}
            </div>
            <h2 className="font-serif text-2xl font-semibold">{shortName} Era &amp; Film-Grain Archive</h2>
          </div>
          <button
            type="button"
            onClick={toggleSound}
            aria-label="Toggle ambient campus sound capsule"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono card-surface"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {soundOn ? "Ambient On (220Hz)" : "Sound Capsule (Muted)"}
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="range"
            min={0}
            max={3}
            value={eraIdx}
            onChange={(e) => setEraIdx(Number(e.target.value))}
            aria-label="Scrub campus era"
            className="w-full accent-current"
          />
          <div className="grid grid-cols-4 text-[11px] font-mono">
            {ERAS.map((era, idx) => (
              <button
                key={era}
                type="button"
                onClick={() => setEraIdx(idx)}
                className={`text-left ${eraIdx === idx ? "font-bold underline" : "opacity-65"}`}
              >
                {era}
              </button>
            ))}
          </div>
          <div className="elevated-surface p-4 text-sm font-serif">
            <span className="font-mono text-xs uppercase mr-2" style={{ color: "var(--accent-gold)" }}>
              [{activeEra}]
            </span>
            {ERA_NOTES[activeEra]}
          </div>
        </div>
      </div>

      {/* Campus Memory Pins / Lexicon / Time-Capsule Tabs */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex gap-2 border-b pb-3 text-xs font-mono" style={{ borderColor: "var(--border-subtle)" }}>
          <button type="button" onClick={() => setTab("pins")} className={`px-3 py-1.5 ${tab === "pins" ? "elevated-surface font-bold" : "opacity-70"}`}>
            <MapPin className="inline h-3.5 w-3.5 mr-1" />Memory Pins
          </button>
          <button type="button" onClick={() => setTab("lexicon")} className={`px-3 py-1.5 ${tab === "lexicon" ? "elevated-surface font-bold" : "opacity-70"}`}>
            <BookOpen className="inline h-3.5 w-3.5 mr-1" />Campus Lexicon
          </button>
          <button type="button" onClick={() => setTab("capsule")} className={`px-3 py-1.5 ${tab === "capsule" ? "elevated-surface font-bold" : "opacity-70"}`}>
            <Clock className="inline h-3.5 w-3.5 mr-1" />Time Capsule
          </button>
        </div>

        {tab === "pins" && (
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            {[
              { pin: "Main Gate Lawns", note: "4:00 PM – 6:30 PM Campus Rep Handover Hub" },
              { pin: "Central Library Steps", note: "Midnight exam coffee & quiet study hours" },
              { pin: "Open-Air Amphitheatre", note: "Annual fest headliner & batch photo spot" },
            ].map((p) => (
              <div key={p.pin} className="elevated-surface p-4 space-y-1">
                <div className="font-mono font-bold">{p.pin}</div>
                <div style={{ color: "var(--text-secondary)" }}>{p.note}</div>
              </div>
            ))}
          </div>
        )}

        {tab === "lexicon" && (
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="elevated-surface p-4">
              <span className="font-mono font-bold">Batch Drop:</span> Coordinated 25+ unit MOQ run locked by cutoff timestamp.
            </div>
            <div className="elevated-surface p-4">
              <span className="font-mono font-bold">Secret Zone:</span> Inner-hem memory patch or under-collar whisper stitch.
            </div>
          </div>
        )}

        {tab === "capsule" && (
          <div className="elevated-surface p-4 text-xs font-mono">
            {shortName} Capsule Archive • Preserving batch crests, coordinates, and press-ready embroidery DST masters since founding.
          </div>
        )}
      </div>

      {/* Moderated Memory Wall */}
      <div className="card-surface p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-2xl font-semibold flex items-center gap-2">
            <Sparkles className="h-5 w-5" style={{ color: "var(--accent-gold)" }} />
            Moderated Campus Memory Wall
          </h3>
          <span className="text-[11px] font-mono" style={{ color: "var(--text-secondary)" }}>
            Pre-publish DPDP PII &amp; harassment filter active
          </span>
        </div>

        <form onSubmit={handlePostMemory} className="grid gap-3 sm:grid-cols-4">
          <input
            required
            placeholder="Your Name"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className="px-3 py-2 text-xs elevated-surface"
          />
          <input
            required
            placeholder="Batch (e.g. 2026)"
            value={batchYear}
            onChange={(e) => setBatchYear(e.target.value)}
            className="px-3 py-2 text-xs elevated-surface"
          />
          <input
            required
            minLength={6}
            placeholder="Share a campus memory (no emails/phones)..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="sm:col-span-2 px-3 py-2 text-xs elevated-surface"
          />
          <button
            type="submit"
            className="sm:col-span-4 py-2 text-xs font-mono uppercase tracking-widest"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            Pin Memory to {activeEra}
          </button>
        </form>

        {statusMsg && <p className="text-xs font-mono">{statusMsg}</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          {memories.map((m) => (
            <div key={m.id} className="elevated-surface p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono" style={{ color: "var(--text-secondary)" }}>
                <span>{m.author_name} • Class of {m.batch_year} • {m.era}</span>
                <button
                  type="button"
                  onClick={() => void handleReport(m.id)}
                  aria-label="Report memory"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <Flag className="h-3 w-3" />
                  Report
                </button>
              </div>
              <p className="text-sm font-serif">{m.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
