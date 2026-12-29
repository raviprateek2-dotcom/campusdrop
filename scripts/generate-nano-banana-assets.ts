import { generateNanoBananaAssets } from "@/lib/media/nano-banana";
import { logger } from "@/lib/logger";

async function main() {
  const res = await generateNanoBananaAssets();
  logger.info(
    { colleges: res.colleges.length, gallery: res.gallery.length },
    "Generated unique per-college and gallery Nano Banana assets + manifest.json",
  );
}

main().catch((err) => {
  logger.error({ err }, "Asset generation failed");
  process.exit(1);
});
