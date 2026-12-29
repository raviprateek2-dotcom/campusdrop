import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getEnv } from "@/lib/env";

export interface NanoBananaAssetSpec {
  id: string;
  slug: string;
  collegeId: string;
  institution: string;
  collection: string;
  garment: "HOODIE" | "TEE" | "POLO" | "SWEATSHIRT";
  gsm: number;
  aesthetic: "Heritage" | "Architectural" | "Retro" | "Fest";
  palette: {
    primary: string;
    accent: string;
    surface: string;
  };
  prompt: string;
  seed: number;
  dimensions: { width: number; height: number };
  rights_basis: "OFFICIAL_MOU" | "CAMPUS_INSPIRED";
}

export interface NanoBananaManifestEntry extends NanoBananaAssetSpec {
  publicPath: string;
  checksum: string;
  generator: "nano-banana-api" | "deterministic-editorial-plate";
  generatedAt: string;
}

export const LUXURY_ASSET_CATALOG: NanoBananaAssetSpec[] = [
  {
    id: "nb_uwa_crawley",
    slug: "uwa-crawley-heritage",
    collegeId: "col_uwa",
    institution: "UWA Perth",
    collection: "Crawley Heritage",
    garment: "HOODIE",
    gsm: 420,
    aesthetic: "Heritage",
    palette: { primary: "#003087", accent: "#DAAA00", surface: "#0E1624" },
    prompt: "Editorial luxury lookbook studio photograph of a 420 GSM navy boxy hoodie with gold bullion crest embroidery, soft limestone shadow, 85mm medium format.",
    seed: 191101,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_uwa_winthrop",
    slug: "uwa-winthrop-architectural",
    collegeId: "col_uwa",
    institution: "UWA Perth",
    collection: "Winthrop Architectural",
    garment: "TEE",
    gsm: 240,
    aesthetic: "Architectural",
    palette: { primary: "#1B2A4A", accent: "#C5A059", surface: "#F2EFE9" },
    prompt: "Minimalist architectural fashion editorial of 240 GSM ecru heavyweight tee featuring Winthrop Hall colonnade linework in deep navy puff ink.",
    seed: 191102,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_uwa_retro",
    slug: "uwa-campus-life-retro",
    collegeId: "col_uwa",
    institution: "UWA Perth",
    collection: "Campus Life Retro",
    garment: "POLO",
    gsm: 240,
    aesthetic: "Retro",
    palette: { primary: "#002B5C", accent: "#E0A82E", surface: "#141923" },
    prompt: "1990s varsity knit pique polo in deep Crawley navy with gold tipped collar, analog film grain, editorial lighting.",
    seed: 191103,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_iimk_hilltop",
    slug: "iimk-hilltop-heritage",
    collegeId: "col_iimk",
    institution: "IIM Kozhikode",
    collection: "Hilltop Heritage",
    garment: "HOODIE",
    gsm: 420,
    aesthetic: "Heritage",
    palette: { primary: "#4A1822", accent: "#C9A24D", surface: "#130D10" },
    prompt: "Luxury editorial lookbook plate of 420 GSM deep maroon fleece hoodie with antique gold crest, monsoon mist lighting.",
    seed: 199601,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_iimk_kampus",
    slug: "iimk-gods-own-kampus",
    collegeId: "col_iimk",
    institution: "IIM Kozhikode",
    collection: "God's Own Kampus",
    garment: "SWEATSHIRT",
    gsm: 350,
    aesthetic: "Heritage",
    palette: { primary: "#123524", accent: "#D4AF37", surface: "#0B1611" },
    prompt: "350 GSM forest green loopback crewneck with golden typography 'God's Own Kampus', tailored drape, luxury fashion campaign.",
    seed: 199602,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_iimk_club",
    slug: "iimk-the-kampus-club",
    collegeId: "col_iimk",
    institution: "IIM Kozhikode",
    collection: "The Kampus Club",
    garment: "TEE",
    gsm: 240,
    aesthetic: "Architectural",
    palette: { primary: "#3B131C", accent: "#E5C158", surface: "#F4F0E8" },
    prompt: "240 GSM combed cotton boxy tee in bone ivory with maroon & gold crest, museum gallery plinth backdrop.",
    seed: 199603,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_iitb_powai",
    slug: "iitb-powai-archive",
    collegeId: "col_iitb",
    institution: "IIT Bombay",
    collection: "Powai Archive '26",
    garment: "HOODIE",
    gsm: 420,
    aesthetic: "Heritage",
    palette: { primary: "#14161B", accent: "#B91C1C", surface: "#0E1014" },
    prompt: "420 GSM obsidian charcoal boxy hoodie with tonal crimson chainstitch embroidery, architectural studio shadows.",
    seed: 195801,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_srcc_brick",
    slug: "srcc-red-brick-atelier",
    collegeId: "col_srcc",
    institution: "SRCC • DU",
    collection: "Red Brick Atelier",
    garment: "TEE",
    gsm: 240,
    aesthetic: "Architectural",
    palette: { primary: "#7F1D1D", accent: "#D6CFC2", surface: "#F6F3EC" },
    prompt: "240 GSM ivory boxy tee with SRCC North Campus colonnade blueprint, warm editorial daylight.",
    seed: 192601,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_nitt_fest",
    slug: "nitt-festember-retro",
    collegeId: "col_nitt",
    institution: "NIT Trichy",
    collection: "Festember '98",
    garment: "TEE",
    gsm: 220,
    aesthetic: "Fest",
    palette: { primary: "#0F172A", accent: "#38BDF8", surface: "#090D16" },
    prompt: "220 GSM midnight navy festival tee with geometric silver-blue halftone print, runway spotlight.",
    seed: 196401,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "OFFICIAL_MOU",
  },
  {
    id: "nb_miranda_terrace",
    slug: "miranda-terrace-pique",
    collegeId: "col_miranda",
    institution: "Miranda House • DU",
    collection: "Terrace Pique",
    garment: "POLO",
    gsm: 240,
    aesthetic: "Retro",
    palette: { primary: "#9A3412", accent: "#FDE68A", surface: "#1F130E" },
    prompt: "240 GSM terracotta pique knit polo with heritage cream crest, editorial portrait framing.",
    seed: 194801,
    dimensions: { width: 900, height: 1120 },
    rights_basis: "CAMPUS_INSPIRED",
  },
];

export function renderEditorialPlateSvg(spec: NanoBananaAssetSpec): string {
  const isLightSurface = spec.palette.surface.toUpperCase().startsWith("#F");
  const fg = isLightSurface ? "#11141A" : "#F6F3EC";
  const muted = isLightSurface ? "#525866" : "#A9B0BE";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${spec.dimensions.width} ${spec.dimensions.height}" width="${spec.dimensions.width}" height="${spec.dimensions.height}">
  <defs>
    <linearGradient id="bg-${spec.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${spec.palette.surface}"/>
      <stop offset="100%" stop-color="${spec.palette.primary}" stop-opacity="0.28"/>
    </linearGradient>
    <radialGradient id="spot-${spec.id}" cx="50%" cy="42%" r="55%">
      <stop offset="0%" stop-color="${spec.palette.accent}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="transparent"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg-${spec.id})"/>
  <rect width="100%" height="100%" fill="url(#spot-${spec.id})"/>
  <rect x="36" y="36" width="${spec.dimensions.width - 72}" height="${spec.dimensions.height - 72}" fill="none" stroke="${spec.palette.accent}" stroke-opacity="0.45" stroke-width="1.5"/>
  <text x="64" y="88" font-family="Georgia, serif" font-size="18" letter-spacing="4" fill="${muted}">${spec.institution.toUpperCase()} • ${spec.aesthetic.toUpperCase()}</text>
  <text x="${spec.dimensions.width - 64}" y="88" text-anchor="end" font-family="monospace" font-size="14" fill="${spec.palette.accent}">${spec.rights_basis}</text>
  <path d="M260 220 L350 185 Q450 220 550 185 L640 220 L735 375 L650 430 L610 350 L610 830 L290 830 L290 350 L250 430 L165 375 Z" fill="${spec.palette.primary}" stroke="${spec.palette.accent}" stroke-width="3"/>
  <rect x="335" y="355" width="230" height="165" fill="none" stroke="${spec.palette.accent}" stroke-dasharray="6 4" stroke-width="1.5"/>
  <text x="450" y="425" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="26" fill="#F6F3EC" letter-spacing="2">${spec.collection.toUpperCase()}</text>
  <text x="450" y="462" text-anchor="middle" font-family="monospace" font-size="14" fill="${spec.palette.accent}">${spec.garment} • ${spec.gsm} GSM • SEED ${spec.seed}</text>
  <line x1="64" y1="965" x2="${spec.dimensions.width - 64}" y2="965" stroke="${spec.palette.accent}" stroke-opacity="0.35"/>
  <text x="64" y="1008" font-family="Georgia, serif" font-size="26" fill="${fg}">${spec.collection}</text>
  <text x="64" y="1042" font-family="monospace" font-size="13" fill="${muted}">NANO BANANA EDITORIAL PLATE • ${spec.dimensions.width}x${spec.dimensions.height} • WATERMARKED PREVIEW</text>
</svg>`;
}

export async function generateNanoBananaAssets(
  outDir = path.resolve(process.cwd(), "public", "media"),
): Promise<NanoBananaManifestEntry[]> {
  const env = getEnv();
  const platesDir = path.join(outDir, "plates");
  fs.mkdirSync(platesDir, { recursive: true });

  const entries: NanoBananaManifestEntry[] = [];

  for (const spec of LUXURY_ASSET_CATALOG) {
    let buffer: Buffer;
    let ext = "svg";
    let generator: NanoBananaManifestEntry["generator"] = "deterministic-editorial-plate";

    if (env.NANO_BANANA_API_KEY) {
      try {
        const res = await fetch("https://api.nanobanana.dev/v1/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.NANO_BANANA_API_KEY}`,
          },
          body: JSON.stringify({
            prompt: spec.prompt,
            seed: spec.seed,
            width: spec.dimensions.width,
            height: spec.dimensions.height,
          }),
        });
        if (res.ok) {
          buffer = Buffer.from(await res.arrayBuffer());
          ext = "png";
          generator = "nano-banana-api";
        } else {
          buffer = Buffer.from(renderEditorialPlateSvg(spec), "utf8");
        }
      } catch {
        buffer = Buffer.from(renderEditorialPlateSvg(spec), "utf8");
      }
    } else {
      buffer = Buffer.from(renderEditorialPlateSvg(spec), "utf8");
    }

    const fileName = `${spec.slug}.${ext}`;
    const filePath = path.join(platesDir, fileName);
    fs.writeFileSync(filePath, buffer);

    const checksum = crypto.createHash("sha256").update(buffer).digest("hex");
    entries.push({
      ...spec,
      publicPath: `/media/plates/${fileName}`,
      checksum,
      generator,
      generatedAt: new Date().toISOString(),
    });
  }

  fs.writeFileSync(
    path.join(outDir, "manifest.json"),
    JSON.stringify(
      {
        version: "6.1.0",
        generatedAt: new Date().toISOString(),
        totalAssets: entries.length,
        assets: entries,
      },
      null,
      2,
    ),
  );

  return entries;
}
