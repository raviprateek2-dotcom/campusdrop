"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { CollegeLogo } from "./CollegeLogo";

const MARQUEE_CAMPUSES = [
  { key: "col_iitb", slug: "iit-bombay", name: "IIT Bombay", tag: "21/25 MOQ" },
  { key: "col_srcc", slug: "srcc-du", name: "SRCC • Delhi University", tag: "24/25 MOQ" },
  { key: "col_iimk", slug: "iim-kozhikode", name: "IIM Kozhikode", tag: "Kampus Club" },
  { key: "col_uwa", slug: "uwa-perth", name: "UWA Perth", tag: "Crawley Heritage" },
  { key: "col_nitt", slug: "nit-trichy", name: "NIT Tiruchirappalli", tag: "Festember '98" },
  { key: "col_nlsiu", slug: "nlsiu-bangalore", name: "NLSIU Bengaluru", tag: "Official MOU" },
  { key: "col_miranda", slug: "miranda-house-du", name: "Miranda House • DU", tag: "Terrace Pique" },
  { key: "col_lsr", slug: "lsr-du", name: "LSR • Delhi University", tag: "Official MOU" },
  { key: "col_iitd", slug: "iit-delhi", name: "IIT Delhi", tag: "Rendezvous" },
  { key: "col_iima", slug: "iim-ahmedabad", name: "IIM Ahmedabad", tag: "Red Brick" },
];

export function CampusCrestMarquee() {
  const items = [...MARQUEE_CAMPUSES, ...MARQUEE_CAMPUSES];

  return (
    <div
      className="w-full overflow-hidden border-y py-4"
      style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
    >
      <motion.div
        className="flex w-max gap-8 px-4"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ repeat: Infinity, ease: "linear", duration: 36 }}
      >
        {items.map((c, idx) => (
          <Link
            key={`${c.key}-${idx}`}
            href={`/colleges/${c.slug}`}
            className="inline-flex items-center gap-3 px-4 py-2 card-surface hover:scale-[1.03] transition-transform shrink-0"
          >
            <CollegeLogo collegeKey={c.key} shortName={c.name} size={32} />
            <div className="leading-tight">
              <div className="text-xs font-bold whitespace-nowrap">{c.name}</div>
              <div className="text-[10px] font-mono uppercase" style={{ color: "var(--accent-gold)" }}>
                {c.tag}
              </div>
            </div>
          </Link>
        ))}
      </motion.div>
    </div>
  );
}
