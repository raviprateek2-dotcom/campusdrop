import { ensureSeeded } from "./seed";
import { logger } from "@/lib/logger";

async function main() {
  await ensureSeeded();
  logger.info("Database schema migrated and seeded successfully");
  process.exit(0);
}

main().catch((err) => {
  logger.error({ err }, "Migration failed");
  process.exit(1);
});
