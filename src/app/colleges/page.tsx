"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, PlusCircle, Building2 } from "lucide-react";
import { resolveCollegeMedia } from "@/lib/media/resolve-media";

interface College {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  parent_id: string | null;
  city: string;
  state_code: string;
  country_code: string;
  tier: string;
  verification_status: string;
  mou_status: string;
  drop_count: number;
}

export default function CollegesPage() {
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState<string>("ALL");
  const [colleges, setColleges] = useState<College[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    shortName: "",
    city: "",
    stateCode: "MH",
    countryCode: "IN",
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadColleges = useCallback(async (q: string) => {
    const res = await fetch(`/api/colleges?q=${encodeURIComponent(q)}`);
    if (res.ok) {
      const data = (await res.json()) as { colleges: College[] };
      setColleges(data.colleges);
    }
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const initialQ = sp.get("q") ?? "";
    setQuery(initialQ);
    void loadColleges(initialQ);
  }, [loadColleges]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void loadColleges(query);
  };

  const handleAddCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const res = await fetch("/api/colleges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setStatusMsg("College added as TIER_0_AUTO (PENDING_REVIEW) and is immediately searchable!");
      setForm({ name: "", shortName: "", city: "", stateCode: "MH", countryCode: "IN" });
      setShowAdd(false);
      void loadColleges(query);
    } else {
      setStatusMsg("Please fill all required fields (minimum 2–3 characters).");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Universal College Directory</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Fuzzy pg_trgm alias search across IITs, NITs, IIMs, DU constituent colleges, and international partners.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-bold"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
        >
          <PlusCircle className="h-4 w-4" />
          Add My College
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-lg p-3 text-sm font-medium elevated-surface">{statusMsg}</div>
      )}

      {showAdd && (
        <form onSubmit={handleAddCollege} className="rounded-xl p-6 card-surface grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <input
            required
            placeholder="Full College Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-md px-3 py-2 text-sm elevated-surface"
          />
          <input
            required
            placeholder="Short Name (e.g. BITS)"
            value={form.shortName}
            onChange={(e) => setForm({ ...form, shortName: e.target.value })}
            className="rounded-md px-3 py-2 text-sm elevated-surface"
          />
          <input
            required
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="rounded-md px-3 py-2 text-sm elevated-surface"
          />
          <input
            required
            placeholder="State (e.g. RJ)"
            value={form.stateCode}
            onChange={(e) => setForm({ ...form, stateCode: e.target.value })}
            className="rounded-md px-3 py-2 text-sm elevated-surface"
          />
          <button
            type="submit"
            className="rounded-md px-4 py-2 text-sm font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            Submit (TIER_0_AUTO)
          </button>
        </form>
      )}

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, alias, or acronym (e.g. SRCC, Powai, IIMK, UWA)..."
          className="w-full rounded-md px-4 py-2.5 text-sm card-surface"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-md px-5 py-2.5 text-sm font-bold"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
        >
          <Search className="h-4 w-4" />
          Search
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: "All Campuses" },
          { key: "IIT", label: "IITs" },
          { key: "NIT", label: "NITs" },
          { key: "IIM", label: "IIMs" },
          { key: "DU", label: "DU Colleges" },
          { key: "GLOBAL", label: "Global (UWA)" },
        ].map((g) => (
          <button
            key={g.key}
            type="button"
            onClick={() => setGroupFilter(g.key)}
            className={`px-3 py-1.5 text-xs font-mono border ${groupFilter === g.key ? "elevated-surface font-bold" : "card-surface opacity-75"}`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {colleges
          .filter((c) => {
            if (groupFilter === "ALL") return true;
            if (groupFilter === "GLOBAL") return c.country_code !== "IN";
            if (groupFilter === "DU") return c.parent_id === "col_du" || c.id === "col_du";
            return c.name.toUpperCase().includes(groupFilter) || c.short_name.toUpperCase().includes(groupFilter);
          })
          .map((c) => (
            <div key={c.id} className="rounded-xl p-5 card-surface flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <Image
                  src={resolveCollegeMedia(c.slug, "hero")}
                  alt={`${c.name} Hero Plate`}
                  width={900}
                  height={1120}
                  className="w-full aspect-[900/1120] object-contain elevated-surface"
                />
                <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold">{c.short_name}</span>
                <span
                  className="rounded px-2 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: c.mou_status === "OFFICIAL_MOU" ? "var(--badge-mou-bg)" : "var(--bg-elevated)",
                    color: c.mou_status === "OFFICIAL_MOU" ? "var(--badge-mou-fg)" : "var(--text-primary)",
                  }}
                >
                  {c.mou_status}
                </span>
              </div>
              <h2 className="font-bold text-base flex items-center gap-1.5">
                <Building2 className="h-4 w-4 shrink-0 opacity-70" />
                {c.name}
              </h2>
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                {c.city}, {c.state_code} ({c.country_code}) • {c.tier} • {c.verification_status}
              </div>
              {c.parent_id && (
                <div className="text-[11px] font-mono" style={{ color: "var(--accent-secondary)" }}>
                  Constituent of Parent University ({c.parent_id})
                </div>
              )}
            </div>
            <div className="flex items-center justify-between pt-2 border-t text-xs" style={{ borderColor: "var(--border-subtle)" }}>
              <Link href={`/colleges/${c.slug}`} className="font-mono hover:underline">
                Campus Shrine →
              </Link>
              <Link
                href={`/customize?college=${encodeURIComponent(c.id)}`}
                className="font-bold hover:underline"
                style={{ color: "var(--accent-primary)" }}
              >
                Create Drop →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
