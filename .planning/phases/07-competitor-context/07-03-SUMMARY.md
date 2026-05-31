---
phase: 07-competitor-context
plan: "03"
subsystem: analysis, ai, competitor
tags: [competitor, prompt-injection, ai-prompt, analysis-pipeline, orchestrator]
dependency_graph:
  requires:
    - src/modules/competitor/types.ts
    - src/modules/competitor/index.ts
    - src/modules/ai/index.ts
    - src/modules/analysis/types.ts
    - src/modules/analysis/index.ts
  provides:
    - src/modules/analysis/types.ts (FullAnalysisResult.competitorData? field)
    - src/modules/ai/index.ts (buildCompetitorSection, extended callClaude)
    - src/modules/analysis/index.ts (Step 3b competitor fetch + resultPayload spread)
  affects:
    - src/app/api/analyze/route.ts (indirectly via runAnalysis)
tech_stack:
  added: []
  patterns:
    - Non-fatal optional enrichment pattern (try/catch -> undefined) for competitor fetch step
    - Query resolution chain (striking_distance -> first GSC query -> inferredKeyword)
    - Prompt section builder function (buildCompetitorSection follows buildIndustrySection pattern)
    - Conditional spread for optional enrichment fields in resultPayload
key_files:
  created: []
  modified:
    - src/modules/analysis/types.ts
    - src/modules/ai/index.ts
    - src/modules/analysis/index.ts
decisions:
  - "Step 3b placed sequentially after detectIndustry (not in parallel with callClaude) — resolves chicken-and-egg: competitor query derived from googleData which is only available post-Step 1"
  - "Query resolution priority: striking_distance GSC query first, fallback to first GSC query, then inferredKeyword — ensures best keyword for competitor discovery"
  - "buildCompetitorSection placed after buildIndustrySection and before buildGoogleSection per D-04"
  - "Competitor content in prompt is post-sanitization structured data (not raw HTML) — placed outside <untrusted_content> tags per D-04 security note"
metrics:
  duration: "~15 minutes"
  completed: "2026-05-31"
  tasks_completed: 2
  files_created: 0
  files_modified: 3
---

# Phase 7 Plan 03: AI Pipeline + Competitor Integration Summary

Competitor data wired into the analysis pipeline and AI prompt: FullAnalysisResult extended with optional competitorData field, buildCompetitorSection() injects competitor snapshots into the Claude prompt after industry context, and runAnalysis() fetches competitor data sequentially after detectIndustry() using a resolved SERP keyword.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Extend FullAnalysisResult type and buildCompetitorSection | 67ef1f9 | src/modules/analysis/types.ts, src/modules/ai/index.ts |
| 2 | Wire fetchCompetitorData into runAnalysis | f1e3e8c | src/modules/analysis/index.ts |

## What Was Built

### Task 1: Type extension + AI prompt builder

**src/modules/analysis/types.ts**
- Imported `CompetitorData` from `../competitor/types`
- Added `competitorData?: CompetitorData` field to `FullAnalysisResult` after `industryResult?`

**src/modules/ai/index.ts**
- Imported `CompetitorData` from `../competitor/types`
- Added `buildCompetitorSection(competitorData?: CompetitorData): string` function before `buildUserMessage` — follows the exact lines-array pattern as `buildIndustrySection()`
- Competitor section format: header, query, per-competitor card (url, title, H1, H2s, meta), gap analysis task instruction
- Extended `callClaude()` with 5th parameter `competitorData?: CompetitorData`
- Extended `buildUserMessage()` with 5th parameter; inserted `${buildCompetitorSection(competitorData)}` after `${buildIndustrySection(industryResult)}` and before `${buildGoogleSection(googleData)}`

### Task 2: Orchestrator integration

**src/modules/analysis/index.ts**
- Imported `fetchCompetitorData` from `../competitor/index` and `CompetitorData` type
- Added Step 3b block after `detectIndustry()`: resolves SERP query (striking_distance -> first GSC query -> inferredKeyword), calls `fetchCompetitorData(serpQuery, userId)` in a non-fatal try/catch
- Passed `competitorData` as 5th argument to `callClaude()`
- Added `...(competitorData ? { competitorData } : {})` to `resultPayload`

## Verification Results

```
grep "competitorData?: CompetitorData" src/modules/analysis/types.ts -> MATCHED
grep "CompetitorData" src/modules/analysis/types.ts -> MATCHED (import + field)
grep "function buildCompetitorSection" src/modules/ai/index.ts -> MATCHED
grep "Gap analysis task:" src/modules/ai/index.ts -> MATCHED
grep "fetchCompetitorData" src/modules/analysis/index.ts -> MATCHED (import + call)
grep "striking_distance" src/modules/analysis/index.ts -> MATCHED
grep "Step 3b" src/modules/analysis/index.ts -> MATCHED
grep "competitorData.*callClaude" src/modules/analysis/index.ts -> MATCHED
grep "competitorData ? { competitorData }" src/modules/analysis/index.ts -> MATCHED
npx tsc --noEmit -> exit code 0 (no TypeScript errors)
npx next build -> PASSED (17/17 pages, 0 errors)
npx vitest run -> 8 test files, 89 tests passed
```

## Deviations from Plan

None — plan executed exactly as written. The D-06 chicken-and-egg note in the plan context was addressed by the sequential pattern (Step 3b after detectIndustry), which the plan already documented as the correct resolution.

## Known Stubs

None — no stubs or placeholder data introduced. `buildCompetitorSection()` returns empty string when `competitorData` is undefined or has no competitors, which is correct production behavior.

## Threat Surface Scan

No new inbound network endpoints introduced. The competitor data passed to `buildCompetitorSection()` consists of sanitized text fields (processed through `sanitizeText()` in 07-02's `fetchCompetitorData`). The competitor section is placed AFTER `</untrusted_content>` in the prompt — treated as trusted structured data derived from external sources, per D-04 security note. No raw scraped content reaches the Claude prompt without prior sanitization.

## Self-Check

```
[ -f "src/modules/analysis/types.ts" ] -> FOUND
[ -f "src/modules/ai/index.ts" ] -> FOUND
[ -f "src/modules/analysis/index.ts" ] -> FOUND
git log | grep "67ef1f9" -> FOUND
git log | grep "f1e3e8c" -> FOUND
npx tsc --noEmit -> PASSED (exit 0)
npx next build -> PASSED
npx vitest run -> 89/89 tests PASSED
```

## Self-Check: PASSED
