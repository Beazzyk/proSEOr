---
phase: 11-why-competitors-outrank-you
plan: 01
subsystem: api
tags: [anthropic, zod, competitor-analysis, averaging, tdd]

# Dependency graph
requires:
  - phase: 10-competitor-intelligence-foundation
    provides: CompetitorSnapshot with wordCount/hasFaq/schemaMarkupPresent/imageAltCount/localKeywordDensity fields; detectFaq and computeLocalKeywordDensity helpers; fetchCompetitorData integrated into runAnalysis
provides:
  - comparison-insight module (types + index): ComparisonInsightSchema, MetricRow, CompetitorComparison, computeCompetitorComparison, buildComparisonPrompt, callClaudeForComparison
  - Step 4c in runAnalysis: non-fatal competitor comparison Claude call persisting comparisonInsight + competitorComparison into JSONB result
affects:
  - 11-02-PLAN (WhyCompetitorsPanel component reads comparisonInsight and competitorComparison from FullAnalysisResult)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "avgDefined: filter undefined before averaging — competitor failed scrapes produce undefined not 0"
    - "majorityDefined: majority vote over defined boolean values; all-undefined returns null"
    - "buildComparisonPrompt: system-computed numbers/booleans only in user message — no scraped text crosses the Claude prompt boundary"
    - "Non-fatal Step 4c: err.name logged (not message) to capture TimeoutError for timeout identification"

key-files:
  created:
    - src/modules/comparison-insight/types.ts
    - src/modules/comparison-insight/index.ts
    - tests/unit/comparison-insight.test.ts
  modified:
    - src/modules/analysis/types.ts
    - src/modules/analysis/index.ts

key-decisions:
  - "avgDefined/majorityDefined are private helpers (not exported) — tested via controlled computeCompetitorComparison inputs"
  - "Step 4c logs err.name not err.message — captures TimeoutError string for non-fatal timeout identification"
  - "buildComparisonPrompt sends no scraped text to Claude — only system-computed numbers/booleans (T-11-01 mitigated)"
  - "ComparisonInsightSchema uses safeParse not parse — returns AiOutputError on failure, never throws Zod exception to caller"

patterns-established:
  - "Comparison prompt: system-computed data only, no untrusted_content fence needed (data is pure numbers/booleans)"
  - "Non-fatal Claude step pattern: if (dataAvailable) { try { compute + callClaude } catch (err) { log err.name } }"

requirements-completed: [COMP-04, COMP-05]

# Metrics
duration: 4min
completed: 2026-06-02
---

# Phase 11 Plan 01: Comparison-Insight Module Summary

**comparison-insight module with avgDefined/majorityDefined averaging helpers, forced tool_use Claude call, and non-fatal Step 4c wired into runAnalysis — 12 unit tests pass, full suite 153 green**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-06-02T02:14:07Z
- **Completed:** 2026-06-02T02:18:01Z
- **Tasks:** 3 (Task 1 RED + Task 2 GREEN are TDD pair; Task 3 integration wiring)
- **Files modified:** 5

## Accomplishments

- Created `src/modules/comparison-insight/types.ts` exporting ComparisonInsightSchema (Zod min 50/max 800), ComparisonInsight, MetricRow, and CompetitorComparison
- Created `src/modules/comparison-insight/index.ts` with avgDefined (skips undefined), majorityDefined (majority vote), computeCompetitorComparison (5 metric rows), buildComparisonPrompt (numbers/booleans only, no scraped text), and callClaudeForComparison (forced tool_use with Zod safeParse validation)
- Wired Step 4c into runAnalysis as non-fatal step — both comparisonInsight and competitorComparison spread into resultPayload for JSONB persistence

## Task Commits

Each task was committed atomically:

1. **Task 1: RED phase — types + test scaffold** - `fff8669` (test)
2. **Task 2: GREEN phase — implement index.ts** - `66edbd6` (feat)
3. **Task 3: Wire into runAnalysis Step 4c** - `f0b0739` (feat)

**Plan metadata:** (docs commit follows)

_Note: Tasks 1+2 are the TDD RED/GREEN pair for this plan_

## Files Created/Modified

- `src/modules/comparison-insight/types.ts` — ComparisonInsightSchema (Zod), MetricRow and CompetitorComparison plain interfaces
- `src/modules/comparison-insight/index.ts` — averaging helpers, computeCompetitorComparison, buildComparisonPrompt, callClaudeForComparison
- `tests/unit/comparison-insight.test.ts` — 12 tests covering schema (4), avgDefined behavior (3), majorityDefined behavior (3), integration (2)
- `src/modules/analysis/types.ts` — added comparisonInsight? and competitorComparison? to FullAnalysisResult
- `src/modules/analysis/index.ts` — Step 4c imports and try/catch block; resultPayload spreads

## Decisions Made

- Private averaging helpers (avgDefined, majorityDefined) are not exported — tested indirectly via computeCompetitorComparison with controlled inputs, which isolates their behavior cleanly
- Step 4c logs `err.name` not `err.message` — captures the string 'TimeoutError' for timeout identification, matching the PATTERNS.md shared non-fatal pattern
- buildComparisonPrompt contains only system-computed numbers/booleans — no scraped text, no untrusted_content fence needed (security boundary enforced by data type, not XML wrapping)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Fixed TypeScript implicit any in test .find() callbacks**
- **Found during:** Task 1 (test scaffold creation)
- **Issue:** `.find(r => ...)` in test file caused TS2339 implicit any errors (TypeScript strict mode); `tsc --noEmit` reported 7 errors
- **Fix:** Added explicit `(r: MetricRow)` parameter type annotation; imported MetricRow type from types.ts
- **Files modified:** tests/unit/comparison-insight.test.ts
- **Verification:** `npx tsc --noEmit` exits 0 after Task 2 creates index.ts
- **Committed in:** fff8669 (Task 1 commit)

**2. [Rule 2 - Missing Critical] Updated SanitizedPage fixture to include all required fields**
- **Found during:** Task 1 (test fixture creation)
- **Issue:** SanitizedPage has many required fields not shown in plan interfaces snippet; fixture was missing url, fetchedAt, h1Count, statusCode, canonical, hasViewport, langAttr, robotsNoindex, OG fields, E-E-A-T fields, LCP fields, link counts, platform detection
- **Fix:** Read actual scraper/types.ts and included all required fields in makeScrapedPage() fixture factory
- **Files modified:** tests/unit/comparison-insight.test.ts
- **Verification:** `npx tsc --noEmit` exits 0
- **Committed in:** fff8669 (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (both Rule 2 — missing critical for TypeScript strict mode compliance)
**Impact on plan:** Both fixes necessary for correctness under strict mode. No scope creep.

## Issues Encountered

None — plan executed cleanly. TDD RED → GREEN cycle completed as specified.

## Known Stubs

None — computeCompetitorComparison uses real averaging logic; callClaudeForComparison makes real API calls (no mocking in production path).

## Threat Flags

No new threat surface beyond the plan's registered threats. T-11-01 (buildComparisonPrompt) and T-11-02 (safeParse validation) are both implemented as specified.

## TDD Gate Compliance

- RED gate commit: `fff8669` — `test(11-01): add failing tests for comparison-insight module (RED)`
- GREEN gate commit: `66edbd6` — `feat(11-01): implement comparison-insight module (GREEN)`

## Self-Check: PASSED

- FOUND: src/modules/comparison-insight/types.ts
- FOUND: src/modules/comparison-insight/index.ts
- FOUND: tests/unit/comparison-insight.test.ts
- FOUND commit fff8669 (RED phase)
- FOUND commit 66edbd6 (GREEN phase)
- FOUND commit f0b0739 (Step 4c wiring)

## Next Phase Readiness

- comparison-insight module complete: WhyCompetitorsPanel component (Plan 11-02) can import comparisonInsight and competitorComparison from FullAnalysisResult
- Both fields are optional — if comparison fails, results page renders without the panel (graceful degradation)
- No blockers for Plan 11-02

---
*Phase: 11-why-competitors-outrank-you*
*Completed: 2026-06-02*
