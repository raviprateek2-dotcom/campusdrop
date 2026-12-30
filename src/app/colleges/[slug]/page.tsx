import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { CollegeShrineClient } from "@/components/CollegeShrineClient";
import { resolveCollegeMedia } from "@/lib/media/resolve-media";
import { CollegeLogo } from "@/components/CollegeLogo";

export default async function CollegeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureSeeded();
  const { slug } = await params;

  const colRes = await dbQuery<{
    id: string;
    slug: string;
    name: string;
    short_name: string;
    city: string;
    state_code: string;
    country_code: string;
    mou_status: string;
    tier: string;
    verification_status: string;
  }>(
    `SELECT * FROM colleges
     WHERE slug = $1 OR id = $1 OR ($1 = 'uwa' AND slug = 'uwa-perth')
     LIMIT 1`,
    [slug],
  );

  const college = colRes.rows[0];
  if (!college) notFound();

  const dropsRes = await dbQuery<{
    id: string;
    slug: string;
    title: string;
    garment: string;
    gsm: number;
    base_price_inr: string;
    preview_url: string;
  }>("SELECT id, slug, title, garment, gsm, base_price_inr, preview_url FROM drops WHERE college_id = $1 AND takedown_active = FALSE", [college.id]);

  const memoriesRes = await dbQuery<{
    id: string;
    author_name: string;
    batch_year: string;
    era: string;
    body: string;
  }>("SELECT id, author_name, batch_year, era, body FROM college_memories WHERE college_id = $1 AND moderation_status = 'APPROVED' ORDER BY created_at DESC LIMIT 20", [college.id]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <div className="border-b pb-8 space-y-3" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
          <span>{college.short_name}</span>
          <span>•</span>
          <span>{college.city}, {college.state_code} ({college.country_code})</span>
          <span>•</span>
          <span>{college.mou_status}</span>
        </div>
        <div className="flex items-center gap-4">
          <CollegeLogo collegeKey={college.id} shortName={college.short_name} size={56} />
          <h1 className="text-4xl sm:text-5xl font-serif font-semibold tracking-tight">{college.name}</h1>
        </div>
        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href={`/customize?college=${encodeURIComponent(college.id)}`}
            className="rounded-none px-5 py-2.5 text-xs font-semibold uppercase tracking-widest"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-primary-fg)" }}
          >
            Open {college.short_name} Studio
          </Link>
          <Link href="/colleges" className="rounded-none px-5 py-2.5 text-xs font-semibold uppercase tracking-widest card-surface">
            All Institutions
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {(["hero", "campus", "hoodieFront", "hoodieBack", "teeFront"] as const).map((slot, idx) => (
          <div key={slot} className="card-surface p-2 space-y-1">
            <Image
              src={resolveCollegeMedia(college.slug, slot)}
              alt={`${college.short_name} ${slot}`}
              width={900}
              height={1120}
              priority={idx === 0}
              className="w-full aspect-[900/1120] object-contain elevated-surface"
            />
            <div className="text-[10px] font-mono uppercase text-center" style={{ color: "var(--text-secondary)" }}>
              {slot}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-serif font-semibold">Active &amp; Archive Drops</h2>
        {dropsRes.rows.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            No active drops yet. Launch the first {college.short_name} capsule from the Studio.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {dropsRes.rows.map((d) => (
              <div key={d.id} className="card-surface p-5 space-y-3">
                <Image
                  src={d.preview_url}
                  alt={d.title}
                  width={900}
                  height={1120}
                  className="w-full aspect-[900/1120] object-contain elevated-surface p-2"
                />
                <div className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
                  {d.garment} • {d.gsm} GSM
                </div>
                <div className="font-serif text-lg font-semibold">{d.title}</div>
                <div className="flex items-center justify-between pt-2 text-xs font-mono">
                  <span>₹{Number(d.base_price_inr).toLocaleString("en-IN")}</span>
                  <div className="flex gap-3">
                    <Link href={`/drop/${d.slug}`} className="underline">Drop</Link>
                    <Link href={`/customize?college=${encodeURIComponent(college.id)}&drop=${encodeURIComponent(d.slug)}&garment=${d.garment}&gsm=${d.gsm}`} className="underline">
                      Customize →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CollegeShrineClient
        slug={college.slug}
        shortName={college.short_name}
        city={college.city}
        countryCode={college.country_code}
        initialMemories={memoriesRes.rows}
      />
    </div>
  );
}
