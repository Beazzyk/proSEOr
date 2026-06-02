---
phase: 12-content-gap-analysis
plan: "01"
subsystem: content-gap
tags: [ai, zod, content-gap, prompt-injection, tdd, pipeline]
dependency_graph:
  requires:
    - src/modules/comparison-insight/index.ts
    - src/modules/competitor/index.ts
    - src/modules/analysis/index.ts
    - src/modules/ai/types.ts
    - src/modules/scraper/types.ts
    - src/modules/vertical/types.ts
  provides:
    - src/modules/content-gap/types.ts
    - src/modules/content-gap/index.ts
    - bodySnippet on CompetitorSnapshot
    - contentGapAnalysis on FullAnalysisResult
    - Step 4d in runAnalysis pipeline
  affects:
    - src/modules/competitor/types.ts
    - src/modules/competitor/index.ts
    - src/modules/analysis/types.ts
    - src/modules/analysis/index.ts
tech_stack:
  added: []
  patterns:
    - forced tool_use with report_content_gaps tool name
    - ContentGapAnalysisSchema Zod validation at AI boundary
    - untrusted_content XML fencing for all scraped body text
    - non-fatal pipeline step with err.name logging convention
    - AbortSignal.timeout(45_000) for AI call timeout
    - vi.hoisted() for Vitest mock function accessible before vi.mock hoisting
key_files:
  created:
    - src/modules/content-gap/types.ts
    - src/modules/content-gap/index.ts
    - tests/unit/content-gap.test.ts
  modified:
    - src/modules/competitor/types.ts
    - src/modules/competitor/index.ts
    - src/modules/analysis/types.ts
    - src/modules/analysis/index.ts
decisions:
  - Zod max(8) on topics array enforces Claude's output at parse boundary — no post-processing needed
  - bodySnippet added only to happy-path snapshot; failed-scrape partial snapshot deliberately omits it per Pitfall 1 avoidance
  - vi.hoisted() used for mockCreate to make it available when vi.mock factory runs (vi.mock is hoisted above const declarations)
  - err.name logged in Step 4d catch block (not err.message) — consistent with Step 4c convention confirmed in STATE.md
metrics:
  duration: "~15 minutes"
  completed: "2026-06-02"
  tasks_completed: 2
  files_changed: 7
---

# Phase 12 Plan 01: Content-Gap Backend Module Summary

**One-liner:** Zod-validated content-gap Claude module with untrusted_content XML fencing, bodySnippet capture in competitor scraping loop, and non-fatal Step 4d wired into runAnalysis pipeline.

## What Was Built

### src/modules/content-gap/types.ts
Zod schema for Claude's output:
- `ContentGapTopicSchema`: topic (min 1, max 100), competitorCount (int 1–3), impact (enum High/Medium/Low), rationale (min 1, max 300)
- `ContentGapAnalysisSchema`: topics array max 8 items (0 allowed — no forced hallucination)
- TypeScript types inferred from schemas

### src/modules/content-gap/index.ts
Claude call module following comparison-insight pattern:
- `buildGapPrompt()`: wraps scraped.bodyText and competitor.bodySnippet values in `<untrusted_content>` XML fences with source attributes; skips competitors without bodySnippet; includes Industry when industryResult is known
- `callClaudeForGapAnalysis()`: forced tool_use with `report_content_gaps`, max_tokens 800, AbortSignal.timeout(45_000), Zod safeParse validation; AiOutputError codes: TIMEOUT/NO_TOOL_USE/VALIDATION_ERROR/AI_ERROR
- SYSTEM_PROMPT contains load-bearing CRITICAL SECURITY RULE (D-09)

### Competitor module modifications
- `competitor/types.ts`: added `bodySnippet?: string` to CompetitorSnapshot after localKeywordDensity
- `competitor/index.ts`: added `bodySnippet: trunc(sanitizeText(scraped.bodyText), 2000)` to happy-path snapshot only; failed-scrape path untouched

### Analysis pipeline modifications
- `analysis/types.ts`: added `contentGapAnalysis?: ContentGapAnalysis` to FullAnalysisResult
- `analysis/index.ts`: added Step 4d after Step 4c — non-fatal, guarded by `competitors.some(c => c.bodySnippet)`, logs `err.name`, uses truthy spread pattern for resultPayload

### tests/unit/content-gap.test.ts
27 tests covering:
- ContentGapTopicSchema: topic/competitorCount/impact/rationale field validation with boundary values
- ContentGapAnalysisSchema: 0 items (valid), 8 items (valid), 9 items (rejected)
- buildGapPrompt: XML fence presence, competitor skip when no bodySnippet, body text confined inside XML tags, Industry line conditional
- callClaudeForGapAnalysis: TIMEOUT/NO_TOOL_USE/VALIDATION_ERROR error paths, happy paths with 0 and multiple topics

## Verification Results

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` | PASS (0 errors) |
| `npx vitest run tests/unit/content-gap.test.ts` | 27/27 passed |
| `npx vitest run tests/unit/` | 180/180 passed (no regressions) |
| bodySnippet in competitor/types.ts | PASS |
| bodySnippet in competitor/index.ts (happy-path only) | PASS — only line 422, not in failed-scrape block |
| contentGapAnalysis in analysis/types.ts | PASS |
| Step 4d in analysis/index.ts | PASS |
| untrusted_content fencing in content-gap/index.ts | PASS |
| CRITICAL SECURITY RULE in SYSTEM_PROMPT | PASS |
| report_content_gaps tool name | PASS |
| max_tokens: 800 | PASS |
| err.name in Step 4d catch block | PASS |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing feature] vi.hoisted() for Vitest mock accessibility**
- **Found during:** Task 1 — Claude call error tests
- **Issue:** `vi.mock()` is hoisted to top of file at runtime, but `const mockCreate = vi.fn()` is not hoisted with it; the mock factory closure tried to reference an uninitialized binding causing `ReferenceError: Cannot access 'mockCreate' before initialization`
- **Fix:** Used `vi.hoisted(() => ({ mockCreate: vi.fn() }))` which Vitest hoists together with `vi.mock`, ensuring the function is available when the mock factory executes
- **Files modified:** tests/unit/content-gap.test.ts
- **Commit:** fed27c3 (included in Task 1 commit)

**2. [Rule 1 - Bug] IndustryResult fixture missing detectedEntities field**
- **Found during:** Task 1 — TypeScript strict mode check
- **Issue:** Test fixtures for `buildGapPrompt()` industryResult tests passed `{ industry, location, confidence }` but `IndustryResult` interface requires `detectedEntities: VerticalEntities`
- **Fix:** Added `detectedEntities: {}` to both test fixture objects
- **Files modified:** tests/unit/content-gap.test.ts
- **Commit:** fed27c3

## Known Stubs

None. All functionality is fully wired. `contentGapAnalysis` will be populated on analyses where competitor body snippets are present and Claude call succeeds. Plan 02 adds the UI panel.

## Threat Flags

No new threat surfaces beyond what the plan's threat model covers. The `<untrusted_content>` fencing and CRITICAL SECURITY RULE are implemented as specified (T-12-01, T-12-02, T-12-03 mitigations applied).

## Self-Check: PASSED

All created files exist on disk. Both task commits verified in git log.

| Item | Status |
|------|--------|
| src/modules/content-gap/types.ts | FOUND |
| src/modules/content-gap/index.ts | FOUND |
| tests/unit/content-gap.test.ts | FOUND |
| commit fed27c3 (Task 1) | FOUND |
| commit 7da6da3 (Task 2) | FOUND |
