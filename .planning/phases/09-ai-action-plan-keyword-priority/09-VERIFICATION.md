---
phase: 09-ai-action-plan-keyword-priority
verified: 2026-06-01T15:05:00Z
status: passed
score: 14/14 must-haves verified
overrides_applied: 0
re_verification: false
---

# Phase 9: AI Action Plan + Keyword Priority Verification Report

**Phase Goal:** Every analysis opens with a "Top 3 Actions" card showing the highest-impact SEO changes the user can make, each with expected impact (High/Medium/Low) and a one-sentence rationale. Keyword Opportunities gain a computed Priority column so users know what to act on first.
**Verified:** 2026-06-01T15:05:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | callClaudeForActionPlan returns exactly 3 actions, each with title/impact/rationale | VERIFIED | `src/modules/action-plan/index.ts` line 146: function exists, uses forced `tool_use` with `ACTION_TOOL_NAME`, Zod `ActionPlanSchema.safeParse()` validates output |
| 2 | ActionPlanSchema rejects any result with fewer or more than 3 actions | VERIFIED | `src/modules/action-plan/types.ts` line 11: `z.array(ActionSchema).length(3)`; unit tests confirm 2-action and 4-action inputs both return `success: false` |
| 3 | computeKeywordPriorities assigns High to lowest-difficulty when GSC data is absent | VERIFIED | `src/modules/action-plan/priority.ts` lines 12-29: difficulty-only fallback path; unit test "assigns High priority to lowest-difficulty proposal without GSC" passes |
| 4 | computeKeywordPriorities assigns 3 distinct priority levels for 3 differently-scored proposals | VERIFIED | `priority.ts` tertile logic with `Math.max(1, Math.round(n/3))` boundaries; unit test "assigns 3 distinct priorities for 3 proposals without GSC" passes |
| 5 | KeywordProposalSchema accepts priority: 'High' and also accepts missing priority (backward compat) | VERIFIED | `src/modules/ai/types.ts` line 24: `priority: z.enum(['High', 'Medium', 'Low']).optional()`; both backward-compat unit tests pass |
| 6 | buildActionPlanPrompt wraps title/h1/bodyText in untrusted_content tags | VERIFIED | `src/modules/action-plan/index.ts` lines 133+139: opening and closing `<untrusted_content>` tags present; system prompt contains injection guard text |
| 7 | runAnalysis persists actionPlan and enriched keywordProposals in the JSONB result | VERIFIED | `src/modules/analysis/index.ts` line 159: `recommendations: { ...recommendations, keywordProposals: enrichedKeywordProposals }`; line 166: `...(actionPlan ? { actionPlan } : {})` in resultPayload |
| 8 | ActionPlanPanel renders at the very top of the right column, before the Claude's take block | VERIFIED | `src/app/dashboard/analysis/[id]/page.tsx` line 257: ActionPlanPanel at line 257, "Claude's take" comment at line 260 — correct order confirmed |
| 9 | ActionPlanPanel shows 3 numbered cards each with a title, impact badge (High/Medium/Low), and rationale text | VERIFIED | `src/components/action-plan-panel.tsx` lines 35-64: maps actions, renders numbered circle, title `<span>`, `IMPACT_CONFIG[action.impact]` badge, and `<p>` rationale for each |
| 10 | Impact badge High uses brand-500 color, Medium uses amber, Low uses zinc | VERIFIED | `action-plan-panel.tsx` lines 12-15: `IMPACT_CONFIG` High → `text-brand-300 bg-brand-500/10`, Medium → `text-amber-300 bg-amber-500/10`, Low → `text-zinc-400 bg-zinc-500/10` |
| 11 | Results page hides ActionPlanPanel when result.actionPlan is undefined (old analyses do not crash) | VERIFIED | `page.tsx` line 256: `{result.actionPlan && ( <ActionPlanPanel ... /> )}` — conditional guard present |
| 12 | KeywordProposals table shows a Priority badge per row when p.priority is defined | VERIFIED | `src/components/keyword-proposals.tsx` lines 28-31+63-72: `PRIORITY_CONFIG` defined; `{p.priority && PRIORITY_CONFIG[p.priority] && ...}` renders badge |
| 13 | Priority badge hidden per-row when p.priority is undefined (backward compat with old analyses) | VERIFIED | `keyword-proposals.tsx` line 63: `p.priority &&` short-circuits badge render when field is absent |
| 14 | TypeScript compilation exits 0 — no type errors across all modified files | VERIFIED | `npx tsc --noEmit` exits 0 with no output |

**Score:** 14/14 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/modules/action-plan/types.ts` | ActionSchema, ActionPlanSchema, ActionPlan, ActionPlanAction types | VERIFIED | All 4 exports present; `.length(3)` enforced on actions array |
| `src/modules/action-plan/priority.ts` | computeKeywordPriorities() pure formula function | VERIFIED | Exports `computeKeywordPriorities` and `Priority`; GSC + difficulty formula implemented with tertile normalization |
| `src/modules/action-plan/index.ts` | callClaudeForActionPlan(), buildActionPlanPrompt() | VERIFIED | Both functions exported; also re-exports `computeKeywordPriorities` from priority.ts |
| `tests/unit/action-plan.test.ts` | Unit tests for schema + formula (7+ test cases) | VERIFIED | 8 test cases (plan cited 7 — tertile boundary fix added a case); all 8 pass |
| `src/components/action-plan-panel.tsx` | ActionPlanPanel component accepting actions: ActionPlanAction[] | VERIFIED | Exports `ActionPlanPanel`, accepts `actions: ActionPlanAction[]`, full card layout |
| `src/components/keyword-proposals.tsx` | Updated KeywordProposals with Priority badge column | VERIFIED | `PRIORITY_CONFIG` added, conditional badge rendered per row |
| `src/modules/analysis/types.ts` | FullAnalysisResult gains actionPlan?: ActionPlan | VERIFIED | Line 29: `actionPlan?: ActionPlan` with correct import from `../action-plan/types` |
| `src/modules/analysis/index.ts` | runAnalysis calls computeKeywordPriorities then callClaudeForActionPlan | VERIFIED | Lines 120+128: correct order; both calls present; non-fatal try/catch on callClaudeForActionPlan |
| `src/modules/ai/types.ts` | KeywordProposalSchema gains optional priority field, exported | VERIFIED | Line 24: `priority: z.enum(['High', 'Medium', 'Low']).optional()`; `KeywordProposalSchema` is `export const` |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `src/modules/analysis/index.ts` | `src/modules/action-plan/index.ts` | `callClaudeForActionPlan(resultPayload)` | WIRED | Line 8 import, line 128 call site — present and called |
| `src/modules/analysis/index.ts` | `src/modules/action-plan/priority.ts` | `computeKeywordPriorities(proposals, gscData)` | WIRED | Line 8 import (via index.ts), line 120 call site — present and called before callClaudeForActionPlan |
| `src/modules/analysis/types.ts` | `src/modules/action-plan/types.ts` | `actionPlan?: ActionPlan import` | WIRED | Line 7: `import type { ActionPlan } from '../action-plan/types'`; line 29: field used in FullAnalysisResult |
| `src/modules/ai/types.ts` | `KeywordProposalSchema` | `priority optional field added` | WIRED | Line 24: field present as `.optional()` |
| `src/app/dashboard/analysis/[id]/page.tsx` | `src/components/action-plan-panel.tsx` | `{result.actionPlan && <ActionPlanPanel actions={...} />}` | WIRED | Lines 16+256-258: import and conditional render both present |
| `src/components/keyword-proposals.tsx` | `KeywordProposal.priority` | `{p.priority && PRIORITY_CONFIG[p.priority] && <span>}` | WIRED | Lines 63-72: conditional badge render using p.priority |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| `action-plan-panel.tsx` | `actions` | `result.actionPlan.actions` from Supabase JSONB, populated by `callClaudeForActionPlan()` in `runAnalysis()` | Yes — Claude forced tool_use response, Zod-validated, persisted to JSONB | FLOWING |
| `keyword-proposals.tsx` | `p.priority` | `p.priority` from `enrichedKeywordProposals`, populated by `computeKeywordPriorities()` in `runAnalysis()` before DB insert | Yes — formula output (`impressions × positionFactor × diffFactor`), persisted in JSONB recommendations | FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| All action-plan unit tests pass | `npm run test:unit -- --reporter=verbose` | 109/109 tests pass (8 action-plan specific) | PASS |
| TypeScript compiles clean | `npx tsc --noEmit` | Exits 0, no output | PASS |
| ActionPlanPanel appears before Claude's take in page.tsx | `grep -n "ActionPlanPanel\|Claude's take"` | ActionPlanPanel at line 257, Claude's take at line 260 | PASS |
| computeKeywordPriorities called before callClaudeForActionPlan in analysis/index.ts | Line number comparison | computeKeywordPriorities at line 120, callClaudeForActionPlan at line 128 | PASS |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| ACT-01 | 09-02 | Analysis results page shows "Top 3 Actions" card at the very top, above score and all other sections | SATISFIED | ActionPlanPanel inserted as first element in right column (line 257), before Claude's take (line 260) |
| ACT-02 | 09-02 | Each action card shows title, expected impact (High/Medium/Low), and a one-sentence rationale tailored to the specific page | SATISFIED | ActionPlanPanel renders numbered card with title span, IMPACT_CONFIG badge, and rationale `<p>` per action |
| ACT-03 | 09-01 | Actions generated by a dedicated Claude call receiving full analysis result, selecting 3 highest-ROI changes | SATISFIED | `callClaudeForActionPlan()` exists in `action-plan/index.ts` with forced tool_use; called from `runAnalysis()` |
| ACT-04 | 09-01, 09-02 | Keyword Opportunities table shows Priority column (High/Medium/Low) computed from GSC impressions × (1 − position/100) × (1 − difficulty/100) | SATISFIED | `computeKeywordPriorities()` implements exact formula; priority persisted in JSONB; Priority badge rendered per row in keyword-proposals.tsx |

---

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
|------|---------|----------|--------|
| None found | — | — | — |

Scanned all modified files for: TODO/FIXME/placeholders, empty return values, hardcoded empty arrays/objects, stub handlers, disconnected props. No blockers or warnings identified.

---

### Human Verification Required

Human verification was completed and APPROVED by the user prior to this verification run. The following items were approved:

1. **Action Plan card visual layout** — ActionPlanPanel appears at the very top of the right column with Zap icon header, 3 numbered cards, correct brand/amber/zinc color badges, rationale text.
2. **Backward compatibility** — Old analyses (pre-Phase 9) load without errors; no Action Plan card appears when `result.actionPlan` is undefined.
3. **Priority badges in Keyword Opportunities** — Per-row Priority badges (High Priority / Med Priority / Low Priority) appear for analyses run after Phase 9; absent for old analyses.
4. **Insertion order** — Right column reads: Action Plan → Claude's take → Search & Traffic Data → AI Rewrites → Keyword Opportunities → Competitor Landscape → Content Generator → Issues.

All items: APPROVED.

---

### Gaps Summary

No gaps. All 14 must-haves verified. All 4 requirement IDs (ACT-01 through ACT-04) satisfied. TypeScript clean. Full test suite (109 tests) green. Human verification approved.

---

_Verified: 2026-06-01T15:05:00Z_
_Verifier: Claude (gsd-verifier)_
