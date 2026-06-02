---
phase: 11-why-competitors-outrank-you
plan: 02
subsystem: ui
tags: [react, server-component, competitor-analysis, tailwind]

# Dependency graph
requires:
  - phase: 11-why-competitors-outrank-you
    plan: 01
    provides: ComparisonInsight, CompetitorComparison types and module; comparisonInsight + competitorComparison fields on FullAnalysisResult
provides:
  - WhyCompetitorsPanel Server Component: 5-row metrics table with StatusBadge (OK/Gap/—), AI insight paragraph, null fallback
  - Results page with WhyCompetitorsPanel replacing CompetitorPanel
affects:
  - src/app/dashboard/analysis/[id]/page.tsx (CompetitorPanel removed, WhyCompetitorsPanel wired)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "StatusBadge: null → zinc-500 dash; true → emerald OK; false → rose Gap — three-state boolean badge pattern"
    - "formatValue: null → em dash; boolean → Yes/No; number/string + optional unit suffix"
    - "hasAnyMetric guard: rows.some(r => r.avgCompetitor !== null) — prevents empty table when all scrapes failed"
    - "Server Component with no 'use client': pure data display, no interactivity needed"

key-files:
  created:
    - src/components/why-competitors-panel.tsx
  modified:
    - src/app/dashboard/analysis/[id]/page.tsx

key-decisions:
  - "WhyCompetitorsPanel is a Server Component — data arrives as props from the server-rendered results page, no client-side state needed"
  - "CompetitorData type import kept in page.tsx — still used for the as CompetitorData cast on WhyCompetitorsPanel's competitorData prop"
  - "hasAnyMetric check: rows can exist (from computeCompetitorComparison) but all avgCompetitor values may be null if all competitors failed scraping; this guard shows the fallback message in that case"

# Metrics
duration: 2min
completed: 2026-06-02
---

# Phase 11 Plan 02: WhyCompetitorsPanel Component Summary

**WhyCompetitorsPanel Server Component with 5-metric comparison table (OK/Gap/— badges), AI insight paragraph, and null fallback — CompetitorPanel fully replaced on the results page**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-06-02T00:20:15Z
- **Completed:** 2026-06-02T00:21:48Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Created `src/components/why-competitors-panel.tsx` as a Server Component (no 'use client') with:
  - `StatusBadge` helper: three-state (null → zinc dash, true → emerald OK, false → rose Gap)
  - `formatValue` helper: null → em dash, boolean → Yes/No, number/string with optional unit
  - `MetricTableRow` helper: metric name + your page value + avg competitor value + status badge
  - Column headers: Metric / Your Page / Avg Competitor / Status
  - `hasAnyMetric` guard: shows fallback text when all competitor scrapes failed (all avgCompetitor null)
  - AI insight paragraph section below the table (only rendered when comparisonInsight.paragraph present)
  - Full null fallback when neither competitorComparison nor comparisonInsight is available
- Updated `src/app/dashboard/analysis/[id]/page.tsx`:
  - Replaced `CompetitorPanel` import with `WhyCompetitorsPanel`
  - Added `ComparisonInsight, CompetitorComparison` type imports from comparison-insight module
  - Changed section label from "Competitor Landscape" to "Why Competitors Outrank You"
  - Passes `competitorData`, `competitorComparison`, `comparisonInsight` props to component

## Task Commits

1. **Task 1: Create WhyCompetitorsPanel Server Component** — `ce20941` (feat)
2. **Task 2: Swap CompetitorPanel import and section in results page** — `62f901e` (feat)

## Files Created/Modified

- `src/components/why-competitors-panel.tsx` — Server Component; exports WhyCompetitorsPanel; 122 lines
- `src/app/dashboard/analysis/[id]/page.tsx` — import swap, type imports added, section label and component replaced

## Decisions Made

- WhyCompetitorsPanel is a Server Component — data arrives via server-rendered props, no interactivity needed, no 'use client' required
- `hasAnyMetric` checks `rows.some(r => r.avgCompetitor !== null)` to distinguish "no comparison computed" from "comparison computed but all competitors returned null metrics" — the fallback message is specific to the latter
- CompetitorData type import retained in page.tsx — still used for the `as CompetitorData` cast on WhyCompetitorsPanel's competitorData prop

## Deviations from Plan

None — plan executed exactly as written. Both tasks implemented verbatim from the plan specification. TypeScript clean on first attempt, no type errors encountered.

## Issues Encountered

None.

## Known Stubs

None — WhyCompetitorsPanel renders live data from FullAnalysisResult props. All null/undefined cases are handled with proper fallbacks (not placeholder text).

## Threat Flags

No new threat surface. T-11-05, T-11-06, T-11-07 from the plan's threat register are all mitigated:
- T-11-07: hasAnyMetric guard and early return null prevent empty/broken renders

## Self-Check: PASSED

- FOUND: src/components/why-competitors-panel.tsx
- FOUND: src/app/dashboard/analysis/[id]/page.tsx (modified)
- FOUND commit ce20941 (Task 1: WhyCompetitorsPanel component)
- FOUND commit 62f901e (Task 2: page.tsx swap)

---
*Phase: 11-why-competitors-outrank-you*
*Completed: 2026-06-02*
