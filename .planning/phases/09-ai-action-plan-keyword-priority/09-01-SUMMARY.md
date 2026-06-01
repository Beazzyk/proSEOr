---
phase: 09-ai-action-plan-keyword-priority
plan: "01"
subsystem: action-plan
tags: [ai, action-plan, keyword-priority, zod, claude, tdd]
dependency_graph:
  requires:
    - src/modules/ai/types.ts (KeywordProposal, AiOutputError)
    - src/modules/analysis/types.ts (FullAnalysisResult)
    - src/modules/google/types.ts (GscPageData)
    - src/modules/content-generator/index.ts (pattern reference)
  provides:
    - src/modules/action-plan/types.ts (ActionSchema, ActionPlanSchema, ActionPlan, ActionPlanAction)
    - src/modules/action-plan/priority.ts (computeKeywordPriorities, Priority)
    - src/modules/action-plan/index.ts (callClaudeForActionPlan, buildActionPlanPrompt)
  affects:
    - src/modules/analysis/types.ts (FullAnalysisResult gains actionPlan?)
    - src/modules/analysis/index.ts (runAnalysis wired with new steps)
    - src/modules/ai/types.ts (KeywordProposalSchema gains optional priority, exported)
tech_stack:
  added: []
  patterns:
    - forced tool_use Claude call with ActionPlanSchema Zod validation
    - tertile normalization for keyword priority (GSC + difficulty formula)
    - untrusted_content fence wrapping scraped fields in AI prompt
    - non-fatal try/catch for optional pipeline steps
key_files:
  created:
    - src/modules/action-plan/types.ts
    - src/modules/action-plan/priority.ts
    - src/modules/action-plan/index.ts
    - tests/unit/action-plan.test.ts
  modified:
    - src/modules/ai/types.ts
    - src/modules/analysis/types.ts
    - src/modules/analysis/index.ts
decisions:
  - "Priority formula uses max(1, round(n/3)) boundaries to ensure High and Low tiers are populated for n<3 (handles 2-proposal edge case where pure float tertiles give Medium instead of Low)"
  - "KeywordProposalSchema exported (was unexported const) to enable unit test imports without breaking internal uses"
metrics:
  duration: "6m 48s"
  completed: "2026-06-01"
  tasks_completed: 2
  files_created: 4
  files_modified: 3
---

# Phase 9 Plan 01: Action-Plan Module — Types, Priority Formula, Claude Call Summary

**One-liner:** Dedicated Claude call generating exactly 3 forced-tool-use SEO actions plus a tertile keyword priority formula wired non-fatally into the analysis pipeline.

## What Was Built

Created a new `src/modules/action-plan/` module following the Phase 8 content-generator pattern:

- **types.ts** — `ActionSchema` (title/impact/rationale with Zod bounds) + `ActionPlanSchema` (`.length(3)` constraint enforcing exactly 3 actions)
- **priority.ts** — `computeKeywordPriorities()` computing `impressions × (1 − position/100) × (1 − difficulty/100)` scores, normalized to High/Medium/Low via tertile boundaries; graceful fallback to difficulty-only when GSC data is absent or unmatched
- **index.ts** — `callClaudeForActionPlan()` with forced `tool_use`, `AbortSignal.timeout(45_000)`, Zod `safeParse()`, and `buildActionPlanPrompt()` with scraped fields wrapped in `<untrusted_content>` fence

**Analysis pipeline changes:**
- `FullAnalysisResult` gains `actionPlan?: ActionPlan`
- `KeywordProposal` gains `priority?: 'High' | 'Medium' | 'Low'` (backward-compatible optional)
- `KeywordProposalSchema` is now exported (was unexported)
- `runAnalysis()` calls `computeKeywordPriorities` (Step 4a) then `callClaudeForActionPlan` (Step 4b) before DB persist; both are non-fatal

## Decisions Made

1. **Tertile boundary formula adjusted for small sets.** Pure float tertiles (`rank < n/3`) produce `Medium` for rank 1 when n=2 (because 1 < 1.33). Fixed to `Math.max(1, Math.round(n/3))` so High and Low always have at least 1 item, matching the test expectation (High/Low for 2 proposals).

2. **`KeywordProposalSchema` exported.** The schema was a module-local `const`. Unit tests import it directly to verify backward compatibility. Made it `export const` — zero internal consumers were broken (no other files imported it).

## TDD Gate Compliance

- RED phase commit `92bebab`: `test(09-01)` — 7 tests failing (import failure on missing `priority.ts`)
- GREEN phase commit `2fba0fe`: `feat(09-01)` — all 109 tests pass, `tsc --noEmit` exits 0

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Priority formula tertile boundary for n=2 produced Medium instead of Low**
- **Found during:** Task 2 GREEN phase (test run)
- **Issue:** Test case with 2 GSC-matched proposals expected High/Low; formula `rank < 2n/3` evaluates `1 < 1.33 = true`, assigning Medium to rank 1 when n=2
- **Fix:** Changed to `max(1, round(n/3))` boundary so Low tier always has at least 1 item
- **Files modified:** `src/modules/action-plan/priority.ts`
- **Commit:** 2fba0fe

**2. [Rule 2 - Missing export] KeywordProposalSchema was not exported**
- **Found during:** Task 2 GREEN phase (test run — `Cannot read properties of undefined (reading 'safeParse')`)
- **Issue:** Test file imports `KeywordProposalSchema` directly; it was declared as module-local `const`
- **Fix:** Added `export` keyword to `KeywordProposalSchema` declaration
- **Files modified:** `src/modules/ai/types.ts`
- **Commit:** 2fba0fe

## Security Coverage (Threat Model)

| Threat ID | Mitigation | Status |
|-----------|-----------|--------|
| T-09-01 | `buildActionPlanPrompt` wraps `extractedElements.title`, `.h1`, `.bodyText` in `<untrusted_content>` fence; system prompt instructs Claude to ignore content inside | Implemented |
| T-09-02 | Zod enforces `title: max(200)`, `rationale: max(400)`; action text rendered as plain text in UI | Implemented (schema) |
| T-09-03 | `ActionPlanSchema.actions.length(3)` rejects any count != 3; pipeline falls back to `actionPlan: undefined` | Implemented |
| T-09-04 | `AbortSignal.timeout(45_000)` on Claude call; non-fatal catch prevents pipeline hang | Implemented |
| T-09-05 | Only user's own analysis data passed to Claude; accepted risk | Documented |

## Known Stubs

None — all fields are fully implemented and will be persisted to JSONB at analysis time.

## Self-Check: PASSED

Files exist:
- `src/modules/action-plan/types.ts` — FOUND
- `src/modules/action-plan/priority.ts` — FOUND
- `src/modules/action-plan/index.ts` — FOUND
- `tests/unit/action-plan.test.ts` — FOUND

Commits exist:
- `92bebab` (RED phase) — FOUND
- `2fba0fe` (GREEN phase) — FOUND

All 109 unit tests pass; `tsc --noEmit` exits 0.
