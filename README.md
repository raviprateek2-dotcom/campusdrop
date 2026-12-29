# CampusDrop v5 — Heavyweight Campus Merch & Bulk Drop Platform

CampusDrop is a full-stack commerce, customizer, campus gallery, and start-to-campus-delivery tracking platform built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Motion (`motion/react`)**, **PostgreSQL (`pg_trgm`)**, and **Redis / BullMQ**.

## Quick Start (Sandbox Mode — Zero External Dependencies)

Sandbox adapters (`DB_ADAPTER=sandbox`, `REDIS_ADAPTER=sandbox`, `STORAGE_ADAPTER=sandbox`, `PAYMENT_ADAPTER=sandbox`) are enabled by default in `.env.example` using in-process PGlite (PostgreSQL + `pg_trgm`), `ioredis-mock`, and local `.sandbox-data/` storage.

```bash
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

Open `http://localhost:3000`.

### Production / Docker Compose

```bash
docker compose config
docker compose up --build
```

## Environment Contract (`src/lib/env.ts`)

`src/lib/env.ts` validates all environment variables at startup using Zod and fails fast in `NODE_ENV=production` if default development secrets or sandbox webhook secrets are still set.

### Swapping Live Keys
1. Set `DB_ADAPTER=postgres` and `DATABASE_URL=postgres://...`
2. Set `REDIS_ADAPTER=redis` and `REDIS_URL=redis://...`
3. Set `STORAGE_ADAPTER=s3`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
4. Set `PAYMENT_ADAPTER=live` with production `RAZORPAY_*` and `STRIPE_*` keys
5. Generate 32+ char random secrets for `SESSION_SECRET`, `CSRF_SECRET`, and `SIGNED_URL_SECRET`

## Git Checkpoint & Guarded Push Automation

Use `scripts/git-checkpoint.sh` (or `node scripts/git-guard.mjs --check-only` on Windows) to safely stage and commit milestone checkpoints:

```bash
bash scripts/git-checkpoint.sh "feat(pricing-cart): add bulk tier GST engine"
bash scripts/git-checkpoint.sh "test(e2e): verify Playwright suite" --push
```

The guardrails:
- Block `.env` files (allowing `.env.example`), `*.pem`, `*.key`, `*.zip`, and binaries `> 5 MB`.
- Scan modified files for private keys and live `sk_live_` / `rzp_live_` credentials.
- Refuse direct commits/pushes to `main`/`master`.
- Require `tsc --noEmit`, `oxlint`, and `npm test` to exit `0` before pushing when `--push` or `GIT_AUTO_PUSH=true` is used.

## Backup & Restore Runbook

```bash
# Backup
DATABASE_URL="postgres://..." bash scripts/backup-db.sh

# Restore
gunzip -c backups/campusdrop_YYYYMMDD_HHMMSS.sql.gz | psql "$DATABASE_URL"
```

## Physical Sample & Printer QC Checklist
- Verify garment GSM (`220-240 GSM` combed jersey, `350-420 GSM` French terry/fleece) before batch print release.
- Inspect Pantone/thread codes and placement coordinates from the signed private print-master bundle (`SVG`, `300+ DPI PNG`, `DST`).
- Upload signed AQL 2.5 batch QC photo proof before marking `QC_PASS`.

## IP, Trademark & DPDP Disclaimers
- **Official MOU vs. Campus-Inspired:** Only institutions with `OFFICIAL_MOU` status carry verified institutional authorization. `CAMPUS_INSPIRED` designs are subject to instant Admin takedown via `/api/admin/takedown` with immutable `takedown_audit_log` entries.
- **DPDP Compliance:** Consent logs, PII-redacted `pino` JSON logs, and `/api/dpdp` export/anonymization endpoints are active while preserving statutory GST/tax ledger records.
