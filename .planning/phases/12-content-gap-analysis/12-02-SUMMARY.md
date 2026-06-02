---
phase: 12-content-gap-analysis
plan: "02"
subsystem: ui
tags: [react, server-component, tailwind, content-gap, lucide]

# Dependency graph
requires:
  - phase: 12-01
    provides: ContentGapAnalysis type, contentGapAnalysis field on FullAnalysisResult

provides:
  - src/components/content-gap-panel.tsx (ContentGapPanel Server Component)
  - ContentGapPanel wired into analysis results page after WhyCompetitorsPanel

affects:
  - analysis results page UI
  - any future phase adding to analysis results layout

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Server Component (no 'use client') for analysis results panel
    - ImpactBadge sub-component pattern (High=rose, Medium=amber, Low=sky color tokens)
    - Belt-and-suspenders guard: outer page guard + inner component null guard

key-files:
  created:
    - src/components/content-gap-panel.tsx
  modified:
    - src/app/dashboard/analysis/[id]/page.tsx

key-decisions:
  - "BookOpen icon chosen for content metaphor (over Target) per RESEARCH.md open question"
  - "competitorCount displayed as N/3 hardcoded denominator — max competitors in system is 3, matching GAP-02 requirement"
  - "Belt-and-suspenders null guard: outer page JSX guards on result.contentGapAnalysis && topics.length > 0 AND inner component returns null when empty — handles old analyses without contentGapAnalysis field"

patterns-established:
  - "ContentGapPanel: Server Component panel pattern — no 'use client', props-only, null guard at top of function body"
  - "ImpactBadge: inline sub-component with High/Medium/Low color token mapping (rose/amber/sky)"

requirements-completed:
  - GAP-03

# Metrics
duration: 6min
completed: 2026-06-02
---

# Phase 12 Plan 02: ContentGapPanel UI Summary

**ContentGapPanel Server Component surfacing missing topics below WhyCompetitorsPanel, with ImpactBadge sub-component (rose/amber/sky) and N/3 competitor count display.**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-06-02T11:27:14Z
- **Completed:** 2026-06-02T11:33:00Z
- **Tasks:** 2 automated (Task 3 is checkpoint:human-verify, pending user approval)
- **Files modified:** 2

## Accomplishments

- ContentGapPanel Server Component created with no 'use client' directive
- ImpactBadge sub-component with High=rose, Medium=amber, Low=sky color tokens matching existing IssueSummaryGrid severity palette
- Panel design tokens match WhyCompetitorsPanel exactly: zinc-900/50 background, border-white/[0.07], rounded-xl, violet accent icon container
- ContentGapPanel wired into analysis results page with dual null guard for old analyses
- Zero TypeScript errors, all 180 unit tests pass (no regressions)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create ContentGapPanel Server Component** - `72831ca` (feat)
2. **Task 2: Wire ContentGapPanel into analysis results page** - `b36acad` (feat)

**Plan metadata (SUMMARY + checkpoint):** pending final commit

## Files Created/Modified

- `src/components/content-gap-panel.tsx` - Server Component with ImpactBadge, topic rows (name, N/3 count, badge, rationale), null guard
- `src/app/dashboard/analysis/[id]/page.tsx` - ContentGapPanel import + conditional render block inserted after WhyCompetitorsPanel, before Content Generator

## Decisions Made

- Used `BookOpen` icon (content metaphor, clear match for "topics to add") over `Target` — resolved RESEARCH.md open question
- Hardcoded `/3` denominator in competitor count display: max competitors in system is 3 (GAP-02 requirement specifies "3/3 competitors" format)
- Belt-and-suspenders null handling: outer page guard `result.contentGapAnalysis && result.contentGapAnalysis.topics.length > 0` before passing non-optional prop to ContentGapPanel; ContentGapPanel has its own `if (!contentGapAnalysis || topics.length === 0) return null` as a second layer

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None. ContentGapPanel renders live data from `result.contentGapAnalysis` populated by the Step 4d pipeline added in Plan 01.

## Threat Flags

No new threat surfaces. React JSX auto-escapes all topic and rationale strings. No `dangerouslySetInnerHTML` in component. Guard conditions prevent null prop (T-12-07 accepted).

## Checkpoint Status

**Task 3 (checkpoint:human-verify) is PENDING user approval.**

To verify:
1. Run `npm run dev`
2. Case A — New analysis with competitor data: submit a URL, scroll past "Why Competitors Outrank You", verify Content Gap Analysis panel appears with topic rows (name, N/3 count, colored badge, rationale)
3. Case B — Old analysis (no bodySnippets): verify no Content Gap Analysis section appears
4. Case C — Visual: confirm zinc-900/50 background, rounded-xl, violet icon container matches WhyCompetitorsPanel

Type "approved" to complete the checkpoint, or describe visual/functional issues.

## Issues Encountered

None.

## Next Phase Readiness

- ContentGapPanel is fully wired; GAP-03 requirement satisfied pending human-verify checkpoint approval
- Phase 12 content gap analysis feature complete end-to-end (backend Plan 01 + UI Plan 02)

## Self-Check

| Item | Status |
|------|--------|
| src/components/content-gap-panel.tsx | FOUND |
| src/app/dashboard/analysis/[id]/page.tsx (modified) | FOUND |
| commit 72831ca (Task 1) | FOUND |
| commit b36acad (Task 2) | FOUND |
| `grep -n "use client" content-gap-panel.tsx` | NOT FOUND (correct) |
| `grep -n "ContentGapPanel" page.tsx` | 2 lines (import + render) |
| TypeScript errors | 0 |
| Unit tests | 180/180 passed |

## Self-Check: PASSED

---
*Phase: 12-content-gap-analysis*
*Completed: 2026-06-02*
