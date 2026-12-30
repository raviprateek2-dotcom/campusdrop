"use client";

import React from "react";

interface CrestStyle {
  bg: string;
  fg: string;
  ring: string;
  monogram: string;
  shape: "shield" | "circle" | "arch";
}

const CREST_MAP: Record<string, CrestStyle> = {
  col_iitb: { bg: "#14161B", fg: "#F6F3EC", ring: "#B91C1C", monogram: "IITB", shape: "shield" },
  "iit-bombay": { bg: "#14161B", fg: "#F6F3EC", ring: "#B91C1C", monogram: "IITB", shape: "shield" },
  col_iitd: { bg: "#1E293B", fg: "#F6F3EC", ring: "#F97316", monogram: "IITD", shape: "shield" },
  "iit-delhi": { bg: "#1E293B", fg: "#F6F3EC", ring: "#F97316", monogram: "IITD", shape: "shield" },
  col_iitm: { bg: "#064E3B", fg: "#F6F3EC", ring: "#F59E0B", monogram: "IITM", shape: "shield" },
  "iit-madras": { bg: "#064E3B", fg: "#F6F3EC", ring: "#F59E0B", monogram: "IITM", shape: "shield" },
  col_nitt: { bg: "#0F172A", fg: "#E0F2FE", ring: "#38BDF8", monogram: "NITT", shape: "circle" },
  "nit-trichy": { bg: "#0F172A", fg: "#E0F2FE", ring: "#38BDF8", monogram: "NITT", shape: "circle" },
  col_iimk: { bg: "#4A1822", fg: "#F6F3EC", ring: "#C9A24D", monogram: "IIMK", shape: "arch" },
  "iim-kozhikode": { bg: "#4A1822", fg: "#F6F3EC", ring: "#C9A24D", monogram: "IIMK", shape: "arch" },
  col_iima: { bg: "#7C2D12", fg: "#F6F3EC", ring: "#F5F2EB", monogram: "IIMA", shape: "arch" },
  "iim-ahmedabad": { bg: "#7C2D12", fg: "#F6F3EC", ring: "#F5F2EB", monogram: "IIMA", shape: "arch" },
  col_du: { bg: "#4C1D95", fg: "#F6F3EC", ring: "#EAB308", monogram: "DU", shape: "shield" },
  du: { bg: "#4C1D95", fg: "#F6F3EC", ring: "#EAB308", monogram: "DU", shape: "shield" },
  col_srcc: { bg: "#7F1D1D", fg: "#F6F3EC", ring: "#D6CFC2", monogram: "SRCC", shape: "arch" },
  "srcc-du": { bg: "#7F1D1D", fg: "#F6F3EC", ring: "#D6CFC2", monogram: "SRCC", shape: "arch" },
  col_hindu: { bg: "#78350F", fg: "#FEF3C7", ring: "#FCD34D", monogram: "HC", shape: "shield" },
  "hindu-du": { bg: "#78350F", fg: "#FEF3C7", ring: "#FCD34D", monogram: "HC", shape: "shield" },
  col_miranda: { bg: "#9A3412", fg: "#FEF3C7", ring: "#FDE68A", monogram: "MH", shape: "circle" },
  "miranda-house-du": { bg: "#9A3412", fg: "#FEF3C7", ring: "#FDE68A", monogram: "MH", shape: "circle" },
  col_stephens: { bg: "#881337", fg: "#F8FAFC", ring: "#E2E8F0", monogram: "SSC", shape: "shield" },
  "st-stephens-du": { bg: "#881337", fg: "#F8FAFC", ring: "#E2E8F0", monogram: "SSC", shape: "shield" },
  col_lsr: { bg: "#1E3A8A", fg: "#FEF3C7", ring: "#FBBF24", monogram: "LSR", shape: "circle" },
  "lsr-du": { bg: "#1E3A8A", fg: "#FEF3C7", ring: "#FBBF24", monogram: "LSR", shape: "circle" },
  col_nlsiu: { bg: "#1E1B4B", fg: "#FEF3C7", ring: "#FBBF24", monogram: "NLSIU", shape: "shield" },
  "nlsiu-bangalore": { bg: "#1E1B4B", fg: "#FEF3C7", ring: "#FBBF24", monogram: "NLSIU", shape: "shield" },
  col_uwa: { bg: "#003087", fg: "#FFFFFF", ring: "#DAAA00", monogram: "UWA", shape: "shield" },
  "uwa-perth": { bg: "#003087", fg: "#FFFFFF", ring: "#DAAA00", monogram: "UWA", shape: "shield" },
  uwa: { bg: "#003087", fg: "#FFFFFF", ring: "#DAAA00", monogram: "UWA", shape: "shield" },
};

export function CollegeLogo({
  collegeKey,
  shortName,
  size = 36,
}: {
  collegeKey: string;
  shortName?: string;
  size?: number;
}) {
  const style = CREST_MAP[collegeKey.toLowerCase()] ?? {
    bg: "#11141A",
    fg: "#F6F3EC",
    ring: "#C5A059",
    monogram: (shortName || "CD").slice(0, 4).toUpperCase(),
    shape: "shield" as const,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-label={`${shortName || style.monogram} Crest`}
      className="shrink-0"
    >
      {style.shape === "shield" && (
        <path
          d="M8 6 H40 V24 C40 34 24 42 24 42 C24 42 8 34 8 24 Z"
          fill={style.bg}
          stroke={style.ring}
          strokeWidth="2.5"
        />
      )}
      {style.shape === "circle" && (
        <circle cx="24" cy="24" r="20" fill={style.bg} stroke={style.ring} strokeWidth="2.5" />
      )}
      {style.shape === "arch" && (
        <path
          d="M8 40 V18 C8 10 15 6 24 6 C33 6 40 10 40 18 V40 Z"
          fill={style.bg}
          stroke={style.ring}
          strokeWidth="2.5"
        />
      )}
      <text
        x="24"
        y="27"
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontWeight="700"
        fontSize={style.monogram.length >= 4 ? "9.5" : "12"}
        fill={style.fg}
        letterSpacing="0.5"
      >
        {style.monogram}
      </text>
    </svg>
  );
}
