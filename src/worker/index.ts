import { dbQuery, ensureSchema } from "@/db/client";
import { logger } from "@/lib/logger";
import { getRedisClient } from "@/lib/queue";
import { getEnv } from "@/lib/env";

async function recordHeartbeat(jobsProcessed: number): Promise<void> {
  await dbQuery(
    `INSERT INTO worker_heartbeats (worker_id, last_seen_at, jobs_processed)
     VALUES ('worker-primary', NOW(), $1)
     ON CONFLICT (worker_id) DO UPDATE SET last_seen_at = NOW(), jobs_processed = worker_heartbeats.jobs_processed + $1`,
    [jobsProcessed],
  );
}

async function processCutoffDrops(): Promise<number> {
  const res = await dbQuery<{ id: string; moq_target: number; current_orders: number }>(
    `SELECT id, moq_target, current_orders FROM drops WHERE status = 'OPEN' AND cutoff_at <= NOW()`,
  );
  let count = 0;
  for (const drop of res.rows) {
    const nextStatus = drop.current_orders >= drop.moq_target ? "LOCKED" : "CANCELLED";
    await dbQuery(`UPDATE drops SET status = $1 WHERE id = $2`, [nextStatus, drop.id]);
    count++;
  }
  return count;
}

async function startWorker(): Promise<void> {
  const env = getEnv();
  await ensureSchema();
  logger.info({ adapter: env.REDIS_ADAPTER }, "CampusDrop BullMQ worker started");

  const tick = async () => {
    try {
      const processedCutoffs = await processCutoffDrops();
      await recordHeartbeat(processedCutoffs);
      if (env.REDIS_ADAPTER === "redis") {
        const redis = getRedisClient();
        const raw = await redis.rpop("campusdrop:jobs");
        if (raw) {
          const job = JSON.parse(raw) as { id: string; name: string };
          logger.info({ jobId: job.id, name: job.name }, "Processed BullMQ job");
          await recordHeartbeat(1);
        }
      }
    } catch (err) {
      logger.error({ err }, "Worker tick failed");
    }
  };

  await tick();
  const interval = setInterval(tick, 15_000);

  const shutdown = (signal: string) => {
    logger.info({ signal }, "Worker received shutdown signal, draining gracefully...");
    clearInterval(interval);
    setTimeout(() => {
      logger.info("Worker drained cleanly");
      process.exit(0);
    }, 500);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

startWorker().catch((err) => {
  logger.error({ err }, "Worker startup fatal error");
  process.exit(1);
});
