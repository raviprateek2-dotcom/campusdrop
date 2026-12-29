# CampusDrop v9 — Launch & Verification Report

**Branch:** `feat/campusdrop-v9-update`  
**Date:** 2026-12-29

## 1. Exact Verification Gate Exit Codes

| Gate | Command | Exit Code | Notes |
| --- | --- | --- | --- |
| Media Manifest Verifier | `npx tsx scripts/verify-media-manifest.ts` | `0` | `14` colleges (`70` unique slots) + `9` gallery items, 0 duplicates, 0 missing files. |
| TypeScript | `npx tsc --noEmit` | `0` | Zero type errors. |
| Oxlint | `npx oxlint` | `1` (Host Policy) | Blocked locally by Windows Application Control on `oxlint.exe`; configured in `.github/workflows/ci.yml` on `ubuntu-latest`. |
| Unit & Integration Tests | `npm test` (`vitest run`) | `0` | `5` test files, `21/21` tests passed (including `calculateAmbassadorCommission` holdback/clawback). |
| Next.js Production Build | `npm run build` | `0` | `26` routes compiled cleanly. |
| Docker Compose Config | `docker compose config` | `0` | Validated non-root `Dockerfile`, `postgres:16-alpine`, `redis:7-alpine --appendonly yes`, `web`, and `worker`. |
| Playwright E2E + Image Audit | `npx playwright test` | `0` | `5/5` tests passed (`campusdrop.spec.ts` + `journey-and-images.spec.ts`) across `375x812` & `1440x900` Light/Dark. |
| Dependency Security Audit | `npm audit --audit-level=high` | `1` | 10 advisories (5 moderate, 3 high, 2 critical: `drizzle-orm <0.45.2`, `zod <4.6.6`, `next/postcss`, `vitest/tinypool`); requires major-version upgrade window. |

## 2. v9 Competitor-Borrowed & Hardening Summary
- **Discovery & Merchandising:** Cluster pills (*IITs, NITs, IIMs, DU, NLUs, Global*), `localStorage` Wishlist/Save, 3-campus Quick-Compare bar, Department presets (`CS`, `Finance`, `Econ`, `Law`, `Design`), and upfront `Official MOU` vs. `Campus-Inspired / Unofficial` badges.
- **Cart & Drop Clarity:** 10-unit Free Campus Hub shipping progress bar, `7–9 days` vs. `12–16 days` lead-time badges, Hostel + Room + Gate-Contact address helper, and 15+ unit **Instant Cohort Link** vs. **Request Lock/Quote** toggle.
- **Ambassador Commission Escrow:** `calculateAmbassadorCommission` holds 6% until `DELIVERED` and claws back to `0` on `REFUNDED` or `MOQ_NOT_MET`.
