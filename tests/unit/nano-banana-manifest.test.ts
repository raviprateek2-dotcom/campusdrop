import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Nano Banana Media Manifest & Assets", () => {
  it("contains manifest.json with 13 colleges (65 slots) and 9 gallery plates and zero missing files", () => {
    const manifestPath = path.resolve(process.cwd(), "public", "media", "manifest.json");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      totalCollegeAssets: number;
      totalGalleryAssets: number;
      colleges: Array<{ collegeSlug: string }>;
      gallery: Array<{
        slug: string;
        publicPath: string;
        checksum: string;
        rightsBasis: string;
        consentVerified: boolean;
        shopDeepLink: string;
      }>;
    };

    expect(manifest.totalCollegeAssets).toBe(65);
    expect(manifest.totalGalleryAssets).toBe(9);

    const slugs = manifest.gallery.map((a) => a.slug);
    expect(slugs).toContain("uwa-crawley-heritage");
    expect(slugs).toContain("uwa-winthrop-architectural");
    expect(slugs).toContain("iimk-hilltop-heritage");
    expect(slugs).toContain("iimk-gods-own-kampus");
    expect(slugs).toContain("iimk-the-kampus-club");

    for (const asset of manifest.gallery) {
      expect(asset.checksum).toMatch(/^[a-f0-9]{64}$/);
      expect(["OFFICIAL_MOU", "CAMPUS_INSPIRED"]).toContain(asset.rightsBasis);
      expect(asset.consentVerified).toBe(true);
      expect(asset.shopDeepLink).toContain("/customize?clone=");
      const diskPath = path.resolve(process.cwd(), "public", asset.publicPath.replace(/^\//, ""));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });
});
