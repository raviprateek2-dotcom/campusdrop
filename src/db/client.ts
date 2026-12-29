import { Pool, type PoolClient } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { getEnv } from "@/lib/env";
import path from "path";
import fs from "fs";
import os from "os";

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface DbExecutor {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
}

let pgPool: Pool | null = null;
let pgliteInstance: PGlite | null = null;
let schemaReadyPromise: Promise<void> | null = null;

async function getPglite(): Promise<PGlite> {
  if (pgliteInstance) return pgliteInstance;
  const env = getEnv();
  if (env.NODE_ENV === "test") {
    pgliteInstance = new PGlite({ extensions: { pg_trgm } });
  } else {
    const baseRoot = process.env.VERCEL === "1" ? os.tmpdir() : process.cwd();
    const dataDir = path.resolve(baseRoot, ".sandbox-data", "pglite");
    fs.mkdirSync(dataDir, { recursive: true });
    pgliteInstance = new PGlite(dataDir, { extensions: { pg_trgm } });
  }
  await pgliteInstance.waitReady;
  return pgliteInstance;
}

function getPgPool(): Pool {
  if (pgPool) return pgPool;
  const env = getEnv();
  pgPool = new Pool({ connectionString: env.DATABASE_URL, max: 10 });
  return pgPool;
}

export async function dbQuery<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  const env = getEnv();
  if (env.DB_ADAPTER === "postgres") {
    const res = await getPgPool().query(sql, params);
    return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
  }
  const pg = await getPglite();
  const res = await pg.query<T>(sql, params);
  return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
}

export async function dbTransaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
  const env = getEnv();
  if (env.DB_ADAPTER === "postgres") {
    const client: PoolClient = await getPgPool().connect();
    try {
      await client.query("BEGIN");
      const res = await fn({
        async query<R = Record<string, unknown>>(sql: string, params: unknown[] = []) {
          const r = await client.query(sql, params);
          return { rows: r.rows as R[], rowCount: r.rowCount ?? r.rows.length };
        },
      });
      await client.query("COMMIT");
      return res;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  const pg = await getPglite();
  return pg.transaction(async (tx) => {
    return fn({
      async query<R = Record<string, unknown>>(sql: string, params: unknown[] = []) {
        const r = await tx.query<R>(sql, params);
        return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
      },
    });
  });
}

const SCHEMA_SQL = `
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('STUDENT', 'CAMPUS_REP', 'DESIGNER', 'VENDOR', 'ADMIN')),
  college_id TEXT,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS colleges (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  aliases JSONB NOT NULL DEFAULT '[]'::jsonb,
  parent_id TEXT REFERENCES colleges(id),
  city TEXT NOT NULL,
  state_code TEXT NOT NULL,
  country_code TEXT NOT NULL DEFAULT 'IN',
  tier TEXT NOT NULL DEFAULT 'TIER_1_PARTNER',
  verification_status TEXT NOT NULL DEFAULT 'VERIFIED',
  mou_status TEXT NOT NULL DEFAULT 'CAMPUS_INSPIRED',
  drop_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS drops (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  college_id TEXT NOT NULL REFERENCES colleges(id),
  garment TEXT NOT NULL,
  gsm INTEGER NOT NULL,
  fit TEXT NOT NULL,
  base_price_inr NUMERIC(12,2) NOT NULL,
  moq_target INTEGER NOT NULL DEFAULT 25,
  current_orders INTEGER NOT NULL DEFAULT 0,
  cutoff_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  takedown_active BOOLEAN NOT NULL DEFAULT FALSE,
  preview_url TEXT NOT NULL,
  print_master_key TEXT NOT NULL,
  aesthetic TEXT NOT NULL DEFAULT 'Heritage',
  mou_badge TEXT NOT NULL DEFAULT 'CAMPUS_INSPIRED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gallery_items (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  college_id TEXT NOT NULL REFERENCES colleges(id),
  garment TEXT NOT NULL,
  gsm INTEGER NOT NULL,
  fit TEXT NOT NULL,
  color_name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  aesthetic TEXT NOT NULL,
  mou_badge TEXT NOT NULL,
  preview_url TEXT NOT NULL,
  print_master_key TEXT NOT NULL,
  consent_release_id TEXT NOT NULL,
  takedown_active BOOLEAN NOT NULL DEFAULT FALSE,
  utm_tag TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS carts (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  guest_token TEXT UNIQUE,
  promo_code TEXT,
  buyer_state TEXT NOT NULL DEFAULT 'KA',
  buyer_country TEXT NOT NULL DEFAULT 'IN',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_lines (
  id TEXT PRIMARY KEY,
  cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  college_id TEXT NOT NULL,
  college_name TEXT NOT NULL,
  garment TEXT NOT NULL,
  gsm INTEGER NOT NULL,
  fit TEXT NOT NULL,
  color_name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  zone_artwork JSONB NOT NULL DEFAULT '{}'::jsonb,
  nickname TEXT,
  roll_number TEXT,
  fulfillment_leg TEXT NOT NULL DEFAULT 'BULK_CAMPUS_DROP',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  college_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PLACED',
  currency TEXT NOT NULL DEFAULT 'INR',
  tax_lane TEXT NOT NULL DEFAULT 'INDIA_GST',
  subtotal_inr NUMERIC(12,2) NOT NULL,
  discount_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  taxable_inr NUMERIC(12,2) NOT NULL,
  cgst_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  sgst_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  igst_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  shipping_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  grand_total_inr NUMERIC(12,2) NOT NULL,
  price_lock_hash TEXT NOT NULL,
  utm_source TEXT,
  ref_code TEXT,
  payment_status TEXT NOT NULL DEFAULT 'PENDING',
  lines_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_fulfillments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  leg_type TEXT NOT NULL,
  stage TEXT NOT NULL,
  milestones_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  qc_photo_url TEXT,
  campus_drop_pin TEXT,
  pickup_otp TEXT,
  pickup_qr_token TEXT,
  unclaimed_sla_at TIMESTAMPTZ,
  handover_verified_by TEXT,
  tracking_code TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS disputes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('CHARGE', 'REFUND', 'CREDIT_NOTE', 'VENDOR_PAYOUT', 'PLATFORM_FEE')),
  amount_inr NUMERIC(12,2) NOT NULL,
  provider TEXT NOT NULL,
  provider_ref TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload_json JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, event_id)
);

CREATE TABLE IF NOT EXISTS consent_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  purpose TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS takedown_audit_log (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('TAKEDOWN', 'RESTORE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS worker_heartbeats (
  worker_id TEXT PRIMARY KEY,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  jobs_processed INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS college_memories (
  id TEXT PRIMARY KEY,
  college_id TEXT NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  batch_year TEXT NOT NULL,
  era TEXT NOT NULL CHECK (era IN ('Orientation', 'Mid-Sems', 'Fest', 'Convocation')),
  body TEXT NOT NULL,
  moderation_status TEXT NOT NULL DEFAULT 'APPROVED' CHECK (moderation_status IN ('APPROVED', 'FLAGGED', 'REMOVED')),
  report_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

export async function ensureSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const statements = SCHEMA_SQL.split(";")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        await dbQuery(stmt);
      }
    })();
  }
  return schemaReadyPromise;
}

export async function resetDbForTest(): Promise<void> {
  schemaReadyPromise = null;
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
  }
}
