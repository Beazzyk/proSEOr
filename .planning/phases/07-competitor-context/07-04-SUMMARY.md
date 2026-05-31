---
phase: 07-competitor-context
plan: "04"
subsystem: ui, competitor
tags: [competitor, ui-component, analysis-results, serp, cta]
dependency_graph:
  requires:
    - src/modules/competitor/types.ts
    - src/modules/analysis/types.ts (FullAnalysisResult.competitorData?)
    - src/components/google-data-panel.tsx (visual pattern)
    - src/app/dashboard/analysis/[id]/page.tsx
  provides:
    - src/components/competitor-panel.tsx (CompetitorPanel)
    - src/app/dashboard/analysis/[id]/page.tsx (Competitor Landscape section wired)
  affects:
    - /dashboard/analysis/[id] (results page adds Competitor Landscape section)
tech_stack:
  added: []
  patterns:
    - CTA card pattern for unauthenticated/unconfigured state (hasCredentials=false)
    - Conditional section rendering (show when data present OR credentials absent)
    - Helper sub-components (Field, CompetitorCard) scoped inside client component file
    - URL truncation via new URL() with hostname+pathname display
key_files:
  created:
    - src/components/competitor-panel.tsx
  modified:
    - src/app/dashboard/analysis/[id]/page.tsx
decisions:
  - "CompetitorCard extracted as named sub-component for readability while keeping all logic in one file"
  - "Conditional section logic: show when (data?.competitors.length || !hasSerp) — matches plan spec exactly"
  - "supabase .single() used for serpSettings query (returns null data, not error, when row absent)"
metrics:
  duration: "~2 minutes"
  completed: "2026-05-31"
  tasks_completed: 2
  files_created: 1
  files_modified: 1
---

# Phase 7 Plan 04: Competitor Landscape UI Summary

CompetitorPanel client component built following the google-data-panel.tsx visual pattern, and wired into the analysis results page below Keyword Opportunities — showing competitor cards when DataForSEO data exists, a CTA when credentials are absent, and nothing when credentials are present but returned no results.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Create CompetitorPanel component | d5cc09f | src/components/competitor-panel.tsx |
| 2 | Wire CompetitorPanel into results page | 9e960a6 | src/app/dashboard/analysis/[id]/page.tsx |

## What Was Built

### Task 1: CompetitorPanel component

**src/components/competitor-panel.tsx**
- `'use client'` component with `Props { data?: CompetitorData; hasCredentials: boolean }`
- Three render states:
  1. `!data && !hasCredentials` — CTA card with Globe2 icon, "Competitor SERP Analysis" heading, description, and "Connect SERP API" link to `/dashboard/settings`
  2. `!data || data.competitors.length === 0` — returns `null` (silent skip)
  3. `data.competitors.length > 0` — SERP query line + one CompetitorCard per competitor
- CompetitorCard: violet icon box header, competitor URL (truncated to 60 chars via `truncateUrl()`), title/H1 via `Field` helper, first 4 H2s as monospace chips (each truncated to 50 chars), meta description truncated to 120 chars
- `truncateUrl()` uses `new URL()` for hostname+pathname display, falls back to raw slice
- Follows `google-data-panel.tsx` card structure: `rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden`

### Task 2: Results page wiring

**src/app/dashboard/analysis/[id]/page.tsx**
- Added imports: `CompetitorPanel` from `@/components/competitor-panel`, `CompetitorData` type from `@/modules/competitor/types`
- Added `hasSerp` check: queries `user_serp_settings` for `dataforseo_login` field after `previousScore` query
- Inserted Competitor Landscape section after Keyword Proposals block, before Issues block
- Section header style matches "Search & Traffic Data" and "Keyword Opportunities": `flex items-center gap-2 mb-4` with `text-[13px] font-semibold text-zinc-100` title and `flex-1 h-px bg-white/[0.05]` divider
- Conditional: `{(result.competitorData?.competitors.length || !hasSerp) && (...)}`

## Verification Results

```
grep "'use client'" src/components/competitor-panel.tsx           -> MATCHED
grep "export function CompetitorPanel" src/components/competitor-panel.tsx -> MATCHED
grep "hasCredentials" src/components/competitor-panel.tsx         -> MATCHED
grep "Connect SERP API" src/components/competitor-panel.tsx       -> MATCHED
grep "/dashboard/settings" src/components/competitor-panel.tsx    -> MATCHED
grep "slice(0, 4)" src/components/competitor-panel.tsx            -> MATCHED
grep "truncateUrl|max-w-[260px]" src/components/competitor-panel.tsx -> MATCHED
grep "120" src/components/competitor-panel.tsx                    -> MATCHED
grep "CompetitorPanel" src/app/dashboard/analysis/[id]/page.tsx   -> MATCHED
grep "CompetitorData" src/app/dashboard/analysis/[id]/page.tsx    -> MATCHED
grep "user_serp_settings" src/app/dashboard/analysis/[id]/page.tsx -> MATCHED
grep "Competitor Landscape" src/app/dashboard/analysis/[id]/page.tsx -> MATCHED
grep "hasCredentials={hasSerp}" src/app/dashboard/analysis/[id]/page.tsx -> MATCHED
npx tsc --noEmit     -> exit code 0 (no TypeScript errors)
npx next build       -> PASSED (17/17 pages, 0 errors)
npx vitest run       -> 8 test files, 89 tests passed
```

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — CompetitorPanel renders real data from `competitorData` or the CTA when credentials are absent. No hardcoded or placeholder data.

## Threat Surface Scan

No new network endpoints introduced. The `user_serp_settings` Supabase query is a read-only server-side query filtered by `user.id` (authenticated user from `requireAuth()`). No new trust boundaries or security surface added.

## Self-Check

```
[ -f "src/components/competitor-panel.tsx" ] -> FOUND
[ -f "src/app/dashboard/analysis/[id]/page.tsx" ] -> FOUND
git log | grep "d5cc09f" -> FOUND
git log | grep "9e960a6" -> FOUND
npx tsc --noEmit -> PASSED (exit 0)
npx next build -> PASSED
npx vitest run -> 89/89 tests PASSED
```

## Self-Check: PASSED
