import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const MOCKUP_PALETTES: Record<string, { bg: string; accent: string; label: string; sub: string }> = {
  "iitb-hoodie-preview.svg": { bg: "#18181B", accent: "#E11D48", label: "IIT BOMBAY", sub: "POWAI ARCHIVE • 420 GSM" },
  "srcc-tee-preview.svg": { bg: "#F5F2EB", accent: "#9A3412", label: "SRCC • DU", sub: "RED BRICK • 240 GSM" },
  "nitt-fest-preview.svg": { bg: "#0F172A", accent: "#38BDF8", label: "NIT TRICHY", sub: "FESTEMBER '98 • 220 GSM" },
  "iimk-crew-preview.svg": { bg: "#14332B", accent: "#FBBF24", label: "IIM KOZHIKODE", sub: "HILLTOP MIST • 350 GSM" },
  "miranda-polo-preview.svg": { bg: "#9A3412", accent: "#FEF3C7", label: "MIRANDA HOUSE", sub: "TERRACE PIQUE • 240 GSM" },
  "uwa-polo-preview.svg": { bg: "#D6CFC2", accent: "#1E3A8A", label: "UWA PERTH", sub: "CRAWLEY VARSITY • 400 GSM" },
  "qc-batch-101.svg": { bg: "#064E3B", accent: "#34D399", label: "QC PASSED • BATCH #101", sub: "AQL 2.5 VERIFIED • 420 GSM" },
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string[] }> },
) {
  const { slug } = await context.params;
  const joined = slug.join("/");
  const safePath = path.resolve(process.cwd(), ".sandbox-data", "storage", "public", joined);

  if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
    const data = fs.readFileSync(safePath);
    const mime = joined.endsWith(".png")
      ? "image/png"
      : joined.endsWith(".jpg") || joined.endsWith(".jpeg")
        ? "image/jpeg"
        : "image/svg+xml";
    return new NextResponse(data, {
      status: 200,
      headers: { "Content-Type": mime, "Cache-Control": "public, max-age=3600" },
    });
  }

  const key = slug[slug.length - 1] ?? "default";
  const palette = MOCKUP_PALETTES[key] ?? {
    bg: "#18181B",
    accent: "#F97316",
    label: "CAMPUSDROP",
    sub: "HEAVYWEIGHT DROP",
  };
  const textColor = palette.bg === "#F5F2EB" || palette.bg === "#D6CFC2" ? "#18181B" : "#FAF8F5";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 720" width="600" height="720">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg}"/>
      <stop offset="100%" stop-color="#09090B" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="600" height="720" rx="24" fill="url(#g)"/>
  <path d="M170 140 L235 110 Q300 135 365 110 L430 140 L485 245 L430 280 L405 225 L405 560 L195 560 L195 225 L170 280 L115 245 Z" fill="${palette.bg}" stroke="${palette.accent}" stroke-width="3"/>
  <rect x="215" y="235" width="170" height="120" rx="10" fill="none" stroke="${palette.accent}" stroke-dasharray="6 4" stroke-width="1.5"/>
  <text x="300" y="290" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="20" fill="${textColor}" letter-spacing="2">${palette.label}</text>
  <text x="300" y="320" text-anchor="middle" font-family="monospace" font-size="11" fill="${palette.accent}">${palette.sub}</text>
  <text x="300" y="645" text-anchor="middle" font-family="monospace" font-size="12" fill="${textColor}" opacity="0.7">WATERMARKED PUBLIC PREVIEW • PRESS MASTER PROTECTED</text>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
