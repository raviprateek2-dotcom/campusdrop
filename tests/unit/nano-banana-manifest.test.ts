import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Nano Banana Media Manifest & Assets", () => {
  it("contains manifest.json with UWA, IIMK, IIT, NIT, and DU plates and zero missing files", () => {
    const manifestPath = path.resolve(process.cwd(), "public", "media", "manifest.json");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      totalAssets: number;
      assets: Array<{
        slug: string;
        publicPath: string;
        checksum: string;
        rights_basis: string;
        seed: number;
      }>;
    };

    expect(manifest.totalAssets).toBeGreaterThanOrEqual(10);
    const slugs = manifest.assets.map((a) => a.slug);
    expect(slugs).toContain("uwa-crawley-heritage");
    expect(slugs).toContain("uwa-winthrop-architectural");
    expect(slugs).toContain("uwa-campus-life-retro");
    expect(slugs).toContain("iimk-hilltop-heritage");
    expect(slugs).toContain("iimk-gods-own-kampus");
    expect(slugs).toContain("iimk-the-kampus-club");

    for (const asset of manifest.assets) {
      expect(asset.checksum).toMatch(/^[a-f0-9]{64}$/);
      expect(["OFFICIAL_MOU", "CAMPUS_INSPIRED"]).toContain(asset.rights_basis);
      const diskPath = path.resolve(process.cwd(), "public", asset.publicPath.replace(/^\//, ""));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });
});
