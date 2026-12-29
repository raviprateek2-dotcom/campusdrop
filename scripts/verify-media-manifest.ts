import fs from "fs";
import path from "path";
import type { CollegeManifestRecord, GalleryManifestRecord, MediaSlot } from "../src/lib/media/nano-banana";

const manifestPath = path.resolve(process.cwd(), "public", "media", "manifest.json");
if (!fs.existsSync(manifestPath)) {
  console.error("ERROR: public/media/manifest.json is missing.");
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
  colleges: CollegeManifestRecord[];
  gallery: GalleryManifestRecord[];
};

const slots: MediaSlot[] = ["hero", "campus", "hoodieFront", "hoodieBack", "teeFront"];
const seenCollegePaths = new Set<string>();
const seenGalleryPaths = new Set<string>();

for (const col of manifest.colleges) {
  for (const slot of slots) {
    const entry = col.slots[slot];
    if (!entry || !entry.publicPath) {
      console.error(`ERROR: Missing slot ${slot} for ${col.collegeSlug}`);
      process.exit(1);
    }
    if (seenCollegePaths.has(entry.publicPath)) {
      console.error(`ERROR: Duplicate college media path ${entry.publicPath}`);
      process.exit(1);
    }
    seenCollegePaths.add(entry.publicPath);

    const diskPath = path.resolve(process.cwd(), "public", entry.publicPath.replace(/^\//, ""));
    if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size === 0) {
      console.error(`ERROR: Missing or zero-byte file: ${diskPath}`);
      process.exit(1);
    }
  }
}

for (const item of manifest.gallery) {
  if (!item.publicPath || !item.shopDeepLink || !item.collegeSlug) {
    console.error(`ERROR: Invalid gallery manifest item ${item.id}`);
    process.exit(1);
  }
  if (seenGalleryPaths.has(item.publicPath)) {
    console.error(`ERROR: Duplicate gallery media path ${item.publicPath}`);
    process.exit(1);
  }
  seenGalleryPaths.add(item.publicPath);

  const diskPath = path.resolve(process.cwd(), "public", item.publicPath.replace(/^\//, ""));
  if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size === 0) {
    console.error(`ERROR: Missing or zero-byte gallery file: ${diskPath}`);
    process.exit(1);
  }
}

console.log(
  `Verified ${manifest.colleges.length} colleges (${seenCollegePaths.size} unique slots) and ${manifest.gallery.length} gallery items with zero duplicates or missing files.`,
);
