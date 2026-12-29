import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getEnv } from "@/lib/env";

export type MediaSlot = "hero" | "campus" | "hoodieFront" | "hoodieBack" | "teeFront";

export interface CollegeMediaSpec {
  collegeSlug: string;
  collegeId: string;
  institution: string;
  primary: string;
  accent: string;
  surface: string;
  rights_basis: "OFFICIAL_MOU" | "CAMPUS_INSPIRED";
}

export interface CollegeManifestRecord {
  collegeId: string;
  collegeSlug: string;
  institution: string;
  rights_basis: "OFFICIAL_MOU" | "CAMPUS_INSPIRED";
  slots: Record<MediaSlot, {
    publicPath: string;
    checksum: string;
    seed: number;
    dimensions: { width: number; height: number };
    prompt: string;
  }>;
}

export interface GalleryManifestRecord {
  id: string;
  slug: string;
  title: string;
  collegeId: string;
  collegeSlug: string;
  garment: "HOODIE" | "TEE" | "POLO" | "SWEATSHIRT";
  gsm: number;
  fit: "OVERSIZED_BOXY" | "REGULAR_UNISEX" | "FITTED_WOMENS";
  colorName: string;
  colorHex: string;
  aesthetic: "Heritage" | "Architectural" | "Retro" | "Fest";
  rightsBasis: "OFFICIAL_MOU" | "CAMPUS_INSPIRED";
  consentVerified: boolean;
  publicPath: string;
  shopDeepLink: string;
  checksum: string;
  seed: number;
  dimensions: { width: number; height: number };
}

export const COLLEGE_SPECS: CollegeMediaSpec[] = [
  { collegeId: "col_du", collegeSlug: "du", institution: "University of Delhi", primary: "#4C1D95", accent: "#EAB308", surface: "#130F26", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_srcc", collegeSlug: "srcc-du", institution: "SRCC • DU", primary: "#7F1D1D", accent: "#D6CFC2", surface: "#F6F3EC", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_hindu", collegeSlug: "hindu-du", institution: "Hindu College • DU", primary: "#78350F", accent: "#FCD34D", surface: "#1A120B", rights_basis: "CAMPUS_INSPIRED" },
  { collegeId: "col_miranda", collegeSlug: "miranda-house-du", institution: "Miranda House • DU", primary: "#9A3412", accent: "#FDE68A", surface: "#1F130E", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_stephens", collegeSlug: "st-stephens-du", institution: "St. Stephen's • DU", primary: "#881337", accent: "#E2E8F0", surface: "#190B12", rights_basis: "CAMPUS_INSPIRED" },
  { collegeId: "col_lsr", collegeSlug: "lsr-du", institution: "LSR • DU", primary: "#1E3A8A", accent: "#FBBF24", surface: "#0E1629", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_iitb", collegeSlug: "iit-bombay", institution: "IIT Bombay", primary: "#14161B", accent: "#B91C1C", surface: "#0E1014", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_iitd", collegeSlug: "iit-delhi", institution: "IIT Delhi", primary: "#1E293B", accent: "#F97316", surface: "#0F172A", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_iitm", collegeSlug: "iit-madras", institution: "IIT Madras", primary: "#064E3B", accent: "#F59E0B", surface: "#0A1B16", rights_basis: "CAMPUS_INSPIRED" },
  { collegeId: "col_nitt", collegeSlug: "nit-trichy", institution: "NIT Tiruchirappalli", primary: "#0F172A", accent: "#38BDF8", surface: "#090D16", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_iimk", collegeSlug: "iim-kozhikode", institution: "IIM Kozhikode", primary: "#4A1822", accent: "#C9A24D", surface: "#130D10", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_iima", collegeSlug: "iim-ahmedabad", institution: "IIM Ahmedabad", primary: "#7C2D12", accent: "#F5F2EB", surface: "#1C100B", rights_basis: "CAMPUS_INSPIRED" },
  { collegeId: "col_nlsiu", collegeSlug: "nlsiu-bangalore", institution: "NLSIU • NLU Bengaluru", primary: "#1E1B4B", accent: "#FBBF24", surface: "#0E0D24", rights_basis: "OFFICIAL_MOU" },
  { collegeId: "col_uwa", collegeSlug: "uwa-perth", institution: "UWA Perth", primary: "#003087", accent: "#DAAA00", surface: "#0E1624", rights_basis: "OFFICIAL_MOU" },
];

export const GALLERY_SPECS: Array<Omit<GalleryManifestRecord, "publicPath" | "checksum" | "dimensions" | "shopDeepLink">> = [
  { id: "gal_1", slug: "uwa-crawley-heritage", title: "Crawley Heritage 420 GSM", collegeId: "col_uwa", collegeSlug: "uwa-perth", garment: "HOODIE", gsm: 420, fit: "OVERSIZED_BOXY", colorName: "Crawley Navy", colorHex: "#003087", aesthetic: "Heritage", rightsBasis: "OFFICIAL_MOU", consentVerified: true, seed: 191101 },
  { id: "gal_2", slug: "uwa-winthrop-architectural", title: "Winthrop Architectural 240 GSM", collegeId: "col_uwa", collegeSlug: "uwa-perth", garment: "TEE", gsm: 240, fit: "OVERSIZED_BOXY", colorName: "Limestone Ecru", colorHex: "#F2EFE9", aesthetic: "Architectural", rightsBasis: "OFFICIAL_MOU", consentVerified: true, seed: 191102 },
  { id: "gal_3", slug: "iimk-hilltop-heritage", title: "Hilltop Heritage 420 GSM", collegeId: "col_iimk", collegeSlug: "iim-kozhikode", garment: "HOODIE", gsm: 420, fit: "OVERSIZED_BOXY", colorName: "Kampus Maroon", colorHex: "#4A1822", aesthetic: "Heritage", rightsBasis: "OFFICIAL_MOU", consentVerified: true, seed: 199601 },
  { id: "gal_4", slug: "iimk-gods-own-kampus", title: "God's Own Kampus 350 GSM", collegeId: "col_iimk", collegeSlug: "iim-kozhikode", garment: "SWEATSHIRT", gsm: 350, fit: "REGULAR_UNISEX", colorName: "Malabar Forest", colorHex: "#123524", aesthetic: "Heritage", rightsBasis: "OFFICIAL_MOU", consentVerified: true, seed: 199602 },
  { id: "gal_5", slug: "iimk-the-kampus-club", title: "The Kampus Club 240 GSM", collegeId: "col_iimk", collegeSlug: "iim-kozhikode", garment: "TEE", gsm: 240, fit: "OVERSIZED_BOXY", colorName: "Bone Ivory", colorHex: "#F4F0E8", aesthetic: "Architectural", rightsBasis: "OFFICIAL_MOU", consentVerified: true, seed: 199603 },
  { id: "gal_6", slug: "iitb-powai-archive", title: "Powai Archive '26 Heavyweight", collegeId: "col_iitb", collegeSlug: "iit-bombay", garment: "HOODIE", gsm: 420, fit: "OVERSIZED_BOXY", colorName: "Obsidian Charcoal", colorHex: "#14161B", aesthetic: "Heritage", rightsBasis: "OFFICIAL_MOU", consentVerified: true, seed: 195801 },
  { id: "gal_7", slug: "srcc-red-brick-atelier", title: "Red Brick Atelier 240 GSM", collegeId: "col_srcc", collegeSlug: "srcc-du", garment: "TEE", gsm: 240, fit: "OVERSIZED_BOXY", colorName: "Bone Ecru", colorHex: "#F6F3EC", aesthetic: "Architectural", rightsBasis: "OFFICIAL_MOU", consentVerified: true, seed: 192601 },
  { id: "gal_8", slug: "nitt-festember-retro", title: "Festember '98 Synth Tee", collegeId: "col_nitt", collegeSlug: "nit-trichy", garment: "TEE", gsm: 220, fit: "REGULAR_UNISEX", colorName: "Midnight Navy", colorHex: "#0F172A", aesthetic: "Fest", rightsBasis: "OFFICIAL_MOU", consentVerified: true, seed: 196401 },
  { id: "gal_9", slug: "miranda-terrace-pique", title: "Miranda Terrace Pique Polo", collegeId: "col_miranda", collegeSlug: "miranda-house-du", garment: "POLO", gsm: 240, fit: "FITTED_WOMENS", colorName: "Terracotta Clay", colorHex: "#9A3412", aesthetic: "Retro", rightsBasis: "CAMPUS_INSPIRED", consentVerified: true, seed: 194801 },
];

function renderPlateSvg(params: {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  primary: string;
  accent: string;
  surface: string;
  badge: string;
  seed: number;
}): string {
  const isLight = params.surface.toUpperCase().startsWith("#F");
  const fg = isLight ? "#11141A" : "#F6F3EC";
  const muted = isLight ? "#4A4D55" : "#A9B0BE";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1120" width="900" height="1120">
  <defs>
    <linearGradient id="bg-${params.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${params.surface}"/>
      <stop offset="100%" stop-color="${params.primary}" stop-opacity="0.32"/>
    </linearGradient>
  </defs>
  <rect width="900" height="1120" fill="url(#bg-${params.id})"/>
  <rect x="36" y="36" width="828" height="1048" fill="none" stroke="${params.accent}" stroke-opacity="0.45" stroke-width="1.5"/>
  <text x="64" y="88" font-family="Georgia, serif" font-size="18" letter-spacing="4" fill="${muted}">${params.eyebrow}</text>
  <text x="836" y="88" text-anchor="end" font-family="monospace" font-size="14" fill="${params.accent}">${params.badge}</text>
  <path d="M260 220 L350 185 Q450 220 550 185 L640 220 L735 375 L650 430 L610 350 L610 830 L290 830 L290 350 L250 430 L165 375 Z" fill="${params.primary}" stroke="${params.accent}" stroke-width="3"/>
  <rect x="335" y="355" width="230" height="165" fill="none" stroke="${params.accent}" stroke-dasharray="6 4" stroke-width="1.5"/>
  <text x="450" y="425" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="24" fill="#F6F3EC" letter-spacing="2">${params.title.slice(0, 22).toUpperCase()}</text>
  <text x="450" y="462" text-anchor="middle" font-family="monospace" font-size="13" fill="${params.accent}">${params.subtitle} • SEED ${params.seed}</text>
  <line x1="64" y1="965" x2="836" y2="965" stroke="${params.accent}" stroke-opacity="0.35"/>
  <text x="64" y="1008" font-family="Georgia, serif" font-size="26" fill="${fg}">${params.title}</text>
  <text x="64" y="1042" font-family="monospace" font-size="13" fill="${muted}">NANO BANANA CUSTOM ASSET • 900x1120 • WATERMARKED PREVIEW</text>
</svg>`;
}

export async function generateNanoBananaAssets(
  outDir = path.resolve(process.cwd(), "public", "media"),
): Promise<{ colleges: CollegeManifestRecord[]; gallery: GalleryManifestRecord[] }> {
  const env = getEnv();
  const platesDir = path.join(outDir, "plates");
  const collegesDir = path.join(outDir, "colleges");
  fs.mkdirSync(platesDir, { recursive: true });
  fs.mkdirSync(collegesDir, { recursive: true });

  const collegeRecords: CollegeManifestRecord[] = [];
  const slots: MediaSlot[] = ["hero", "campus", "hoodieFront", "hoodieBack", "teeFront"];

  for (let cIdx = 0; cIdx < COLLEGE_SPECS.length; cIdx++) {
    const col = COLLEGE_SPECS[cIdx];
    const slotMap = {} as CollegeManifestRecord["slots"];

    for (let sIdx = 0; sIdx < slots.length; sIdx++) {
      const slot = slots[sIdx];
      const seed = 700000 + cIdx * 100 + sIdx;
      const fileName = `${col.collegeSlug}-${slot}.svg`;
      const svg = renderPlateSvg({
        id: `${col.collegeId}-${slot}`,
        eyebrow: `${col.institution.toUpperCase()} • ${slot.toUpperCase()}`,
        title: `${col.institution} ${slot}`,
        subtitle: `CUSTOM ${slot.toUpperCase()}`,
        primary: col.primary,
        accent: col.accent,
        surface: col.surface,
        badge: col.rights_basis,
        seed,
      });
      const buf = Buffer.from(svg, "utf8");
      fs.writeFileSync(path.join(collegesDir, fileName), buf);
      slotMap[slot] = {
        publicPath: `/media/colleges/${fileName}`,
        checksum: crypto.createHash("sha256").update(buf).digest("hex"),
        seed,
        dimensions: { width: 900, height: 1120 },
        prompt: `Luxury editorial ${slot} plate for ${col.institution}`,
      };
    }

    collegeRecords.push({
      collegeId: col.collegeId,
      collegeSlug: col.collegeSlug,
      institution: col.institution,
      rights_basis: col.rights_basis,
      slots: slotMap,
    });
  }

  const galleryRecords: GalleryManifestRecord[] = [];
  for (const g of GALLERY_SPECS) {
    const col = COLLEGE_SPECS.find((c) => c.collegeId === g.collegeId) ?? COLLEGE_SPECS[0];
    let buffer: Buffer;
    let ext = "svg";

    if (env.NANO_BANANA_API_KEY) {
      try {
        const res = await fetch("https://api.nanobanana.dev/v1/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.NANO_BANANA_API_KEY}`,
          },
          body: JSON.stringify({
            prompt: `${g.title} for ${col.institution}, ${g.garment} ${g.gsm} GSM`,
            seed: g.seed,
            width: 900,
            height: 1120,
          }),
        });
        if (res.ok) {
          buffer = Buffer.from(await res.arrayBuffer());
          ext = "png";
        } else {
          buffer = Buffer.from(
            renderPlateSvg({
              id: g.id,
              eyebrow: `${col.institution.toUpperCase()} • ${g.aesthetic.toUpperCase()}`,
              title: g.title,
              subtitle: `${g.garment} • ${g.gsm} GSM`,
              primary: g.colorHex,
              accent: col.accent,
              surface: col.surface,
              badge: g.rightsBasis,
              seed: g.seed,
            }),
            "utf8",
          );
        }
      } catch {
        buffer = Buffer.from(
          renderPlateSvg({
            id: g.id,
            eyebrow: `${col.institution.toUpperCase()} • ${g.aesthetic.toUpperCase()}`,
            title: g.title,
            subtitle: `${g.garment} • ${g.gsm} GSM`,
            primary: g.colorHex,
            accent: col.accent,
            surface: col.surface,
            badge: g.rightsBasis,
            seed: g.seed,
          }),
          "utf8",
        );
      }
    } else {
      buffer = Buffer.from(
        renderPlateSvg({
          id: g.id,
          eyebrow: `${col.institution.toUpperCase()} • ${g.aesthetic.toUpperCase()}`,
          title: g.title,
          subtitle: `${g.garment} • ${g.gsm} GSM`,
          primary: g.colorHex,
          accent: col.accent,
          surface: col.surface,
          badge: g.rightsBasis,
          seed: g.seed,
        }),
        "utf8",
      );
    }

    const fileName = `${g.slug}.${ext}`;
    fs.writeFileSync(path.join(platesDir, fileName), buffer);

    galleryRecords.push({
      ...g,
      publicPath: `/media/plates/${fileName}`,
      shopDeepLink: `/customize?clone=${encodeURIComponent(g.slug)}&college=${encodeURIComponent(g.collegeId)}&garment=${g.garment}&gsm=${g.gsm}&fit=${g.fit}&color=${encodeURIComponent(g.colorName)}&hex=${encodeURIComponent(g.colorHex)}`,
      checksum: crypto.createHash("sha256").update(buffer).digest("hex"),
      dimensions: { width: 900, height: 1120 },
    });
  }

  fs.writeFileSync(
    path.join(outDir, "manifest.json"),
    JSON.stringify(
      {
        version: "8.0.0",
        generatedAt: new Date().toISOString(),
        totalCollegeAssets: collegeRecords.length * 5,
        totalGalleryAssets: galleryRecords.length,
        colleges: collegeRecords,
        gallery: galleryRecords,
      },
      null,
      2,
    ),
  );

  return { colleges: collegeRecords, gallery: galleryRecords };
}
