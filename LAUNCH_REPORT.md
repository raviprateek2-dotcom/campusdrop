# CampusDrop v5 — Launch & Verification Report

**Branch:** `feat/campusdrop-v5`  
**Date:** 2026-12-29

## 1. Verification Gate Results

| Gate | Command | Outcome | Notes |
| --- | --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | **PASS (exit 0)** | Zero type errors across app, APIs, worker, and tests. |
| Oxlint | `npx oxlint` | **BLOCKED BY HOST POLICY** | Windows Application Control policy blocked `node_modules/@oxlint/win32-x64/oxlint.exe`. Configured in `.github/workflows/ci.yml` for Linux CI. |
| Unit & Integration Tests | `npm test` (`vitest run`) | **PASS (14/14, exit 0)** | 3 test files (`pricing-gst.test.ts`, `security-storage-dpdp.test.ts`, `commerce-rbac-webhooks.test.ts`). |
| Next.js Production Build | `npm run build` | **PASS (exit 0)** | 23/23 static pages + dynamic API routes compiled. |
| Docker Compose Config | `docker compose config` | **PASS (exit 0)** | Validated `postgres:16-alpine`, `redis:7-alpine`, `web`, and `worker`. |
| Playwright E2E + Visual Audit | `npx playwright test` | **PASS (3/3, exit 0)** | Verified `/api/health` (`200 ok`), `401`/`403` RBAC, 8 routes at `1440x900` (Light & Dark) and `375x812` (Mobile + Reduced Motion), and CSV-to-checkout flow. |

## 2. UI Screenshot Audit Findings & Fixes Applied
1. **Above-the-Fold Hero Opacity:** Initial screenshot `desktop-light-home.png` caught the Hero `motion.div` mid-fade (`opacity: 0` initial state). Fixed by setting `initial={false}` on the Hero container so Act 1 renders at 100% contrast immediately.
2. **Dark Mode Canvas Inheritance:** Initial `desktop-dark-home.png` showed heading color lag during theme switch. Fixed by binding `background-color: var(--bg-canvas)` and `color: var(--text-primary)` directly to `html, body`.
3. **375px Mobile Overflow:** Initial `375x812` mobile audit caught horizontal overflow on `/cart` from the unbroken CSV format hint string. Fixed by adding `overflow-x: hidden; max-width: 100%` on `html, body` and `break-all` on the CSV format `<code>` hint.

## 3. Git Milestone Checkpoints (`feat/campusdrop-v5`)
- `2fa27f1` — `chore(db): scaffold schema, pg_trgm seed, worker, and guarded CI`
- `8a151e7` — `feat(pricing-cart): add GST pricing engine, RBAC, webhooks, storage, and APIs`
- `b9409b7` — `feat(ui-motion): build 8-act landing, bulk cart, gallery, customizer, and tracker`
- `6d2fc05` — `test(e2e): add Vitest, Playwright visual audit, and README`
- (Pending final commit) — `docs(release): add LAUNCH_REPORT.md`

## 4. Residual Risks & Host Constraints
- **Local Oxlint Binary:** Blocked by Windows Application Control on this host; CI runs `npx oxlint` on `ubuntu-latest`.
- **Docker Daemon:** Docker Desktop engine was not running locally; live container runtime (`postgres` + `redis` + `worker`) was validated via `docker compose config` and simulated in-process via PGlite (`pg_trgm`) + `ioredis-mock`.

## 5. Human-Only Pre-Launch Checklist
1. Provision production PostgreSQL 16 (`pg_trgm` enabled) and Redis 7, and set `DB_ADAPTER=postgres`, `REDIS_ADAPTER=redis`.
2. Replace `SESSION_SECRET`, `CSRF_SECRET`, and `SIGNED_URL_SECRET` with 32+ char cryptographically random secrets.
3. Configure live S3/R2 bucket (`STORAGE_ADAPTER=s3`) with private ACL on `masters/` and public CDN on `public/`.
4. Swap in live Razorpay/Stripe API keys and webhook secrets (`PAYMENT_ADAPTER=live`) and register webhook URLs.
5. Configure `git remote add origin <repo-url>` and run `bash scripts/git-checkpoint.sh "release: v5" --push`.
