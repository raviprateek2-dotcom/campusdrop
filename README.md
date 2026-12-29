# CampusDrop v6.1 — Editorial Luxury Campus Atelier & Bulk Commerce Platform

CampusDrop is a production-hardened, luxury editorial campus apparel platform built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **React Three Fiber (Three.js)**, **Motion (`motion/react`)**, **PostgreSQL (`pg_trgm`)**, and **Redis / BullMQ**.

## Quick Start (Sandbox Mode — Zero External Dependencies)

Sandbox adapters (`DB_ADAPTER=sandbox`, `REDIS_ADAPTER=sandbox`, `STORAGE_ADAPTER=sandbox`, `PAYMENT_ADAPTER=sandbox`) are enabled by default in `.env.example` using in-process PGlite (PostgreSQL + `pg_trgm`), `ioredis-mock`, and local `.sandbox-data/` storage.

```bash
cp .env.example .env
npm install
npx tsx scripts/generate-nano-banana-assets.ts
npm run db:migrate
npm run dev
```

Open `http://localhost:3000`.

### Docker Compose (Production-Like Stack)

```bash
docker compose config
docker compose up --build
```

## 3D / WebGL Garment Rig & Performance Architecture
- **Lazy Client Boundary:** `src/components/three/GarmentStageClient.tsx` loads `GarmentRig3D.tsx` via `next/dynamic(..., { ssr: false })` so SSR stays fast and `/` remains lightweight.
- **Demand Rendering & Context Recovery:** Uses `frameloop="demand"` when idle, procedural high-DPI `CanvasTexture` UV decal projection, `Studio` / `Golden Hour` / `Runway` lighting moods, `webglcontextlost` recovery, and automatic 2D editorial fallback plates for `prefers-reduced-motion` or unavailable WebGL.
- **OFL Typography:** `Cormorant Garamond`, `Plus Jakarta Sans`, and `JetBrains Mono` are self-hosted via `next/font/google`.

## Nano Banana Media Pipeline & Dynamic OG Cards
- **Pipeline:** `src/lib/media/nano-banana.ts` + `scripts/generate-nano-banana-assets.ts` generate `public/media/plates/*` and `public/media/manifest.json` (storing `prompt`, `seed`, `dimensions`, `checksum`, and `rights_basis`).
- **API vs. Fallback:** When `NANO_BANANA_API_KEY` is set, calls Nano Banana API; otherwise renders deterministic editorial plates so zero assets 404.
- **Dynamic OG Routes:** `/drop/[slug]/opengraph-image` and `/colleges/[slug]/opengraph-image`.

## Environment Contract & Live Key Swap-In (`src/lib/env.ts`)
`src/lib/env.ts` validates all variables at startup via Zod and fails fast in `NODE_ENV=production` if default dev secrets are used.
1. Set `DB_ADAPTER=postgres` and `DATABASE_URL=postgres://...`
2. Set `REDIS_ADAPTER=redis` and `REDIS_URL=redis://...`
3. Set `STORAGE_ADAPTER=s3`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
4. Set `PAYMENT_ADAPTER=live` with live `RAZORPAY_*` and `STRIPE_*` keys
5. Set `NANO_BANANA_API_KEY` (optional) and 32+ char random secrets for `SESSION_SECRET`, `CSRF_SECRET`, `SIGNED_URL_SECRET`.

## Git Checkpoint & Guarded Push Automation

```bash
bash scripts/git-checkpoint.sh "feat(ui-motion): ..."
bash scripts/git-checkpoint.sh "test(e2e): ..." --push
```
- Blocks `.env` (except `.env.example`), `*.pem`, `*.key`, `*.zip`, `>5 MB` binaries, and live credentials.
- Refuses direct commits/pushes to `main`/`master`; requires `tsc`, `oxlint`, and `npm test` to exit `0` before `--push`.

## Backup, Restore & DPDP Governance
- **Backup/Restore:** `DATABASE_URL=... bash scripts/backup-db.sh` and `gunzip -c backups/...sql.gz | psql "$DATABASE_URL"`.
- **DPDP & IP:** Versioned consent logs, grievance contact (`grievance@campusdrop.in`), data-processor inventory, `/api/dpdp` export/erasure, and `/api/admin/takedown` kill-switch with immutable `takedown_audit_log`.
