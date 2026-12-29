import Redis from "ioredis";
import RedisMock from "ioredis-mock";
import { getEnv } from "./env";
import { logger } from "./logger";

let redisClient: Redis | InstanceType<typeof RedisMock> | null = null;

export function getRedisClient(): Redis | InstanceType<typeof RedisMock> {
  if (redisClient) return redisClient;
  const env = getEnv();
  if (env.REDIS_ADAPTER === "redis") {
    redisClient = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
  } else {
    redisClient = new RedisMock();
  }
  return redisClient;
}

export async function pingRedis(): Promise<boolean> {
  try {
    const client = getRedisClient();
    const res = await client.ping();
    return res === "PONG";
  } catch {
    return false;
  }
}

export type WorkerJobName =
  | "GENERATE_PO_ZIP"
  | "GENERATE_GST_INVOICE"
  | "PROCESS_DROP_CUTOFF"
  | "SEND_CONSENTED_NOTIFICATION"
  | "CLEANUP_EXPIRED_UPLOADS";

export interface EnqueuedJob {
  id: string;
  name: WorkerJobName;
  payload: Record<string, unknown>;
  enqueuedAt: string;
}

const sandboxQueue: EnqueuedJob[] = [];

export async function enqueueWorkerJob(
  name: WorkerJobName,
  payload: Record<string, unknown>,
): Promise<EnqueuedJob> {
  const job: EnqueuedJob = {
    id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name,
    payload,
    enqueuedAt: new Date().toISOString(),
  };

  const env = getEnv();
  if (env.REDIS_ADAPTER === "sandbox") {
    sandboxQueue.push(job);
    logger.info({ jobId: job.id, name: job.name }, "Enqueued sandbox worker job");
    return job;
  }

  // In Redis mode, push to BullMQ-compatible list/stream
  const client = getRedisClient();
  await client.lpush("campusdrop:jobs", JSON.stringify(job));
  logger.info({ jobId: job.id, name: job.name }, "Enqueued Redis worker job");
  return job;
}

export function getSandboxQueueSnapshot(): EnqueuedJob[] {
  return [...sandboxQueue];
}
