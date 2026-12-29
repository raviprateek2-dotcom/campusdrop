import manifestData from "../../../public/media/manifest.json";
import type { CollegeManifestRecord, GalleryManifestRecord, MediaSlot } from "./nano-banana";

interface ManifestShape {
  colleges: CollegeManifestRecord[];
  gallery: GalleryManifestRecord[];
}

const typedManifest = manifestData as ManifestShape;

export function resolveCollegeMedia(
  collegeSlugOrId: string,
  slot: MediaSlot = "hero",
): string {
  const norm = collegeSlugOrId.toLowerCase();
  const match = typedManifest.colleges.find(
    (c) =>
      c.collegeSlug.toLowerCase() === norm ||
      c.collegeId.toLowerCase() === norm ||
      (norm === "uwa" && c.collegeSlug === "uwa-perth"),
  );
  if (match) {
    return match.slots[slot].publicPath;
  }
  return typedManifest.colleges[0]?.slots[slot].publicPath ?? "/media/colleges/du-hero.svg";
}

export function resolveGalleryMedia(slugOrId: string): GalleryManifestRecord | undefined {
  return typedManifest.gallery.find((g) => g.slug === slugOrId || g.id === slugOrId);
}

export function getAllCollegeMedia(): CollegeManifestRecord[] {
  return typedManifest.colleges;
}
