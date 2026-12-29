# CampusDrop v8 — Launch & Verification Report

**Branch:** `feat/campusdrop-v7-nostalgia`  
**Date:** 2026-12-29

## 1. Exact Verification Gate Exit Codes

| Gate | Command | Exit Code | Notes |
| --- | --- | --- | --- |
| Media Manifest Verifier | `npx tsx scripts/verify-media-manifest.ts` | `0` | 13 colleges (65 unique slots: `hero`, `campus`, `hoodieFront`, `hoodieBack`, `teeFront`) + 9 gallery items, 0 duplicates, 0 missing files. |
| TypeScript | `npx tsc --noEmit` | `0` | Zero type errors. |
| Oxlint | `npx oxlint` | `1` (Host Policy) | Windows Application Control blocks `node_modules/@oxlint/win32-x64/oxlint.exe` locally; configured in `.github/workflows/ci.yml` on `ubuntu-latest`. |
| Unit & Integration Tests | `npm test` (`vitest run`) | `0` | `5` test files, `20/20` tests passed. |
| Next.js Production Build | `npm run build` | `0` | `26` static/dynamic routes compiled cleanly with `metadataBase` and `images.remotePatterns`. |
| Docker Compose Config | `docker compose config` | `0` | Validated non-root `Dockerfile`, `postgres:16-alpine`, `redis:7-alpine --appendonly yes`, `web`, and `worker`. |
| Playwright E2E + Image Audit | `npx playwright test` | `0` | `5/5` tests passed (`campusdrop.spec.ts` + `journey-and-images.spec.ts`) across `375x812` & `1440x900` Light/Dark: 100% `complete && naturalWidth > 0`, `ratioDelta < 0.25`, 0 `pageerror`, 0 `console.error`, 0 unexpected `>= 400` responses. |
