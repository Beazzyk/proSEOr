---
phase: 07-competitor-context
plan: "02"
subsystem: competitor
tags: [competitor, dataforseo, serp, scraping, sanitization, api-client]
dependency_graph:
  requires:
    - src/modules/scraper/index.ts
    - src/modules/scraper/sanitize.ts
  provides:
    - src/modules/competitor/types.ts
    - src/modules/competitor/index.ts
  affects: []
tech_stack:
  added: []
  patterns:
    - DataForSEO SERP API client with HTTP Basic Auth (Buffer.from base64 encoding)
    - Non-fatal optional enrichment pattern (try/catch → return undefined on any failure)
    - Reuse of fetchAndParse() for competitor page scraping
    - sanitizeText() applied per-field with per-type character limits
    - Credential-gated execution (silent skip when user_serp_settings not configured)
key_files:
  created:
    - src/modules/competitor/types.ts
    - src/modules/competitor/index.ts
  modified: []
decisions:
  - "sanitizeText() (not sanitizePage()) used on individual fields — competitor snapshot is a subset of SanitizedPage, not the full object"
  - "AbortSignal.timeout(30_000) on DataForSEO fetch — generous timeout for SERP API latency"
  - "Return { query, competitors: [] } (not undefined) when all 3 scrapes fail — query was resolved, data fetch was attempted"
  - "Types re-exported from index.ts with export type { } for clean module interface"
metrics:
  duration: "~10 minutes"
  completed: "2026-05-30"
  tasks_completed: 2
  files_created: 2
  files_modified: 0
---

# Phase 7 Plan 02: Competitor Discovery Module Summary

DataForSEO SERP API client + competitor page scraper that fetches top-3 organic competitor snapshots per query, sanitizes all text fields, and returns CompetitorData — or undefined when credentials are absent or errors occur.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Define competitor types | 4736743 | src/modules/competitor/types.ts |
| 2 | Implement fetchCompetitorData module | e5814e9 | src/modules/competitor/index.ts |

## What Was Built

### New Module: src/modules/competitor/

**types.ts** — Type definitions:
- `CompetitorSnapshot`: url, title, metaDescription, h1, h2s (up to 8)
- `CompetitorData`: query (SERP query used) + competitors array (always ≤ 3)

**index.ts** — fetchCompetitorData implementation:
- Credential lookup from `user_serp_settings` (dataforseo_login, dataforseo_key) — returns undefined if missing
- POST to `https://api.dataforseo.com/v3/serp/google/organic/live/regular` with HTTP Basic Auth
- Filters items to `type === 'organic'`, takes top 3 URLs
- Calls `fetchAndParse()` for each competitor URL; skips individual failures with console.warn
- Sanitizes all extracted text via `sanitizeText()`: title/metaDescription/h1 → 2000 chars, h2s items → 500 chars
- 429 rate-limit errors logged with userId context; all non-200 responses return undefined
- Entire function wrapped in try/catch — never throws, always returns CompetitorData | undefined

## Verification Results

```
All acceptance criteria greps: PASSED
npx tsc --noEmit → exit code 0 (no TypeScript errors)
```

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — no stubs or placeholder data introduced.

## Threat Surface Scan

**competitor/index.ts** introduces a new outbound network call to DataForSEO API. This is a controlled outbound call with user-supplied credentials, per the phase design. Competitor page content passes through `sanitizeText()` before any use — same security boundary as main scraper. No new inbound endpoints introduced.

All competitor content is treated as untrusted external data per CLAUDE.md security rules and D-04 in 07-CONTEXT.md.

## Self-Check

```
[ -f "src/modules/competitor/types.ts" ] → FOUND
[ -f "src/modules/competitor/index.ts" ] → FOUND
git log | grep "4736743" → FOUND
git log | grep "e5814e9" → FOUND
npx tsc --noEmit → PASSED (exit 0)
```

## Self-Check: PASSED
