import { NextResponse } from "next/server";
import { dbQuery } from "@/db/client";
import { ensureSeeded } from "@/db/seed";
import { pingRedis } from "@/lib/queue";
import { getEnv } from "@/lib/env";

export async function GET() {
  const env = getEnv();
  try {
    await ensureSeeded();
    const dbRes = await dbQuery<{ ok: number }>("SELECT 1 AS ok");
    const dbOk = dbRes.rows[0]?.ok === 1;
    const redisOk = await pingRedis();
    const hb = await dbQuery<{ worker_id: string; last_seen_at: string; jobs_processed: number }>(
      "SELECT worker_id, last_seen_at::text, jobs_processed FROM worker_heartbeats LIMIT 1",
    );

    const healthy = dbOk && redisOk;
    return NextResponse.json(
      {
        status: healthy ? "ok" : "degraded",
        timestamp: new Date().toISOString(),
        adapters: {
          db: env.DB_ADAPTER,
          redis: env.REDIS_ADAPTER,
          storage: env.STORAGE_ADAPTER,
          payment: env.PAYMENT_ADAPTER,
        },
        checks: {
          postgres: dbOk ? "up" : "down",
          redis: redisOk ? "up" : "down",
          worker: hb.rows[0] ?? { worker_id: "sandbox-inline", last_seen_at: new Date().toISOString(), jobs_processed: 0 },
        },
      },
      { status: healthy ? 200 : 503 },
    );
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        error: err instanceof Error ? err.message : "Health check failed",
      },
      { status: 503 },
    );
  }
}
