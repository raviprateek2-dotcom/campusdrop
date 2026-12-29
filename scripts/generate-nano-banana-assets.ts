import { generateNanoBananaAssets } from "@/lib/media/nano-banana";
import { logger } from "@/lib/logger";

async function main() {
  const entries = await generateNanoBananaAssets();
  logger.info({ count: entries.length }, "Generated Nano Banana editorial plates & manifest.json");
}

main().catch((err) => {
  logger.error({ err }, "Nano Banana generation failed");
  process.exit(1);
});
