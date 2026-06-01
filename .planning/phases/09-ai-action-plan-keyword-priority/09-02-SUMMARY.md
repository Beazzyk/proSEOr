---
phase: 09-ai-action-plan-keyword-priority
plan: "02"
subsystem: frontend-components
tags: [ui, action-plan, keyword-priority, tailwind, lucide, react]
dependency_graph:
  requires:
    - src/modules/action-plan/types.ts (ActionPlanAction, ActionPlan — from Wave 1)
    - src/modules/ai/types.ts (KeywordProposal with optional priority — from Wave 1)
    - src/app/dashboard/analysis/[id]/page.tsx (insertion point)
    - src/components/keyword-proposals.tsx (badge extension)
  provides:
    - src/components/action-plan-panel.tsx (ActionPlanPanel component)
    - src/components/keyword-proposals.tsx (Priority badge per row)
  affects:
    - src/app/dashboard/analysis/[id]/page.tsx (ActionPlanPanel wired as first right-column element)
tech_stack:
  added: []
  patterns:
    - Conditional guard {result.actionPlan && ...} for backward compat with old analyses
    - Numbered action cards with impact badge using brand/amber/zinc color system
    - Per-row conditional priority badge following existing SOURCE_CONFIG badge pattern
    - ActionPlan JSONB cast pattern matching CompetitorData / ContentGeneratorOutput in page
key_files:
  created:
    - src/components/action-plan-panel.tsx
  modified:
    - src/components/keyword-proposals.tsx
    - src/app/dashboard/analysis/[id]/page.tsx
decisions:
  - "ActionPlanPanel renders as first element in right column per ACT-01 lock (guard on result.actionPlan for backward compat)"
  - "Priority badge slotted before ml-auto difficulty label preserving flex row layout"
  - "IMPACT_CONFIG and PRIORITY_CONFIG use identical badge dimensions (h-[18px] px-1.5 text-[10px]) to match existing INTENT/SOURCE_CONFIG pattern"
metrics:
  duration: "4m"
  completed: "2026-06-01"
  tasks_completed: 2
  files_created: 1
  files_modified: 2
---

# Phase 9 Plan 02: Frontend Components — ActionPlanPanel + Priority Badges Summary

**One-liner:** ActionPlanPanel component (3 numbered cards with High/Medium/Low impact badges) wired as the first element in the results right column, plus per-row Priority badge in Keyword Opportunities table.

## What Was Built

### Task 1: ActionPlanPanel component + Priority badge in KeywordProposals

**`src/components/action-plan-panel.tsx` (new):**
- `ActionPlanPanel` accepts `actions: ActionPlanAction[]` and renders a dark-panel container with a Zap icon header reading "Action Plan / Top 3 actions"
- Each action renders as a stacked row: numbered circle (1/2/3) + bold title + impact badge (right-aligned), then rationale text indented below
- `IMPACT_CONFIG` maps High → brand-500 green, Medium → amber, Low → zinc (per locked design decisions)
- Guards against empty/missing actions with early return null

**`src/components/keyword-proposals.tsx` (updated):**
- Added `PRIORITY_CONFIG` constant after `SOURCE_CONFIG` with same badge pattern (High → brand-500, Medium → amber, Low → zinc)
- Priority badge rendered conditionally: `{p.priority && PRIORITY_CONFIG[p.priority] && ...}` — hidden when `p.priority` is undefined (backward compat with old analyses)
- Badge slots in between the SOURCE badge and the `ml-auto` difficulty label in the existing flex row

### Task 2: Wire ActionPlanPanel into results page

**`src/app/dashboard/analysis/[id]/page.tsx` (updated):**
- Added imports: `ActionPlanPanel` from `@/components/action-plan-panel` and `ActionPlan` from `@/modules/action-plan/types`
- Inserted `{result.actionPlan && <ActionPlanPanel actions={(result.actionPlan as ActionPlan).actions} />}` as the FIRST element in the right column, before the "Claude's take" block
- Follows the same JSONB cast pattern used for `CompetitorData` and `ContentGeneratorOutput`
- No existing sections moved or modified

## Insertion Order Verified

After insertion, right column reads:
1. **Action Plan** (NEW — conditional on result.actionPlan)
2. Claude's take (UNCHANGED)
3. Search & Traffic Data (UNCHANGED)
4. AI-Optimized Rewrites (UNCHANGED)
5. Keyword Opportunities (UNCHANGED — now shows priority badges via updated component)
6. Competitor Landscape (UNCHANGED)
7. Content Generator (UNCHANGED)
8. All Issues (UNCHANGED)

## Deviations from Plan

None — plan executed exactly as written.

## Security Coverage (Threat Model)

| Threat ID | Mitigation | Status |
|-----------|-----------|--------|
| T-09-06 | action.title rendered via React JSX text node only — no dangerouslySetInnerHTML | Implemented |
| T-09-07 | action.rationale rendered via React JSX `<p>` text node — fully escaped by React | Implemented |
| T-09-08 | `{result.actionPlan && ...}` guard prevents render when field is undefined on old analyses | Implemented |
| T-09-09 | Content displayed only to authenticated owner; accepted risk | Documented |

## Known Stubs

None — ActionPlanPanel renders real data from the JSONB result persisted in Wave 1. Priority badges render from `p.priority` values computed and persisted by `computeKeywordPriorities` in Wave 1.

## Threat Flags

None — no new network endpoints, auth paths, or file access patterns introduced. Components render server-fetched data already validated by Zod in Wave 1 pipeline.

## Self-Check: PASSED

Files exist:
- `src/components/action-plan-panel.tsx` — FOUND
- `src/components/keyword-proposals.tsx` (updated) — FOUND
- `src/app/dashboard/analysis/[id]/page.tsx` (updated) — FOUND

Commits exist:
- `77beea9` (Task 1: ActionPlanPanel + Priority badge) — FOUND
- `c87af27` (Task 2: Wire into results page) — FOUND

TypeScript: `npx tsc --noEmit` exits 0.
Tests: 109/109 passed (10 test files).
