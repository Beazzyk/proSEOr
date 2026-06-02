---
phase: 11-why-competitors-outrank-you
verified: 2026-06-02T02:30:00Z
status: human_needed
score: 13/13 must-haves verified
overrides_applied: 0
human_verification:
  - test: "Open a results page where competitorData has competitors — verify the 'Why Competitors Outrank You' panel renders with 5 labeled rows (Word Count, FAQ Section, Local Keywords, Schema Markup, Image Alt Text)"
    expected: "Panel visible with panel header icon, column headers (Metric / Your Page / Avg Competitor / Status), 5 data rows, colored status badges"
    why_human: "Cannot verify Tailwind CSS rendering, badge color display, or row layout without a browser"
  - test: "Confirm status badge colors: a row where userWins=true shows emerald OK badge; userWins=false shows rose Gap badge; userWins=null shows zinc dash badge"
    expected: "Three visually distinct badge styles matching the three states"
    why_human: "Color rendering is visual-only — cannot verify CSS class application produces correct colors programmatically"
  - test: "Verify AI insight paragraph renders below the metrics table when comparisonInsight is present, preceded by 'AI Insight' label"
    expected: "Paragraph text visible in zinc-300 text below table, with 'AI Insight' label in zinc-500 uppercase"
    why_human: "Text content is AI-generated and conditional; requires live data from a real analysis run"
  - test: "Trigger an analysis on a URL with known competitors — confirm the pipeline runs Step 4c, persists comparisonInsight + competitorComparison in JSONB, and the results page displays the panel"
    expected: "Analysis completes, JSONB result contains both fields, panel visible on results page"
    why_human: "End-to-end flow requires Supabase, live competitor scraping, and a running Anthropic API call"
---

# Phase 11: Why Competitors Outrank You — Verification Report

**Phase Goal:** Enable users to understand why competitors outrank their page — display a 5-metric comparison table (Word Count, FAQ Section, Local Keywords, Schema Markup, Image Alt Text) with user vs averaged competitor values and an AI-generated paragraph explaining competitive gaps in business outcome terms.
**Verified:** 2026-06-02T02:30:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | computeCompetitorComparison returns 5 metric rows with correct user and averaged competitor values | VERIFIED | index.ts exports function producing rows array of length 5; integration test asserts rows.length===5, wordCountRow.userValue===300, wordCountRow.avgCompetitor===1000; 12/12 tests pass |
| 2 | avgDefined skips undefined competitor values rather than treating them as 0 | VERIFIED | avgDefined filters with `v !== undefined` before averaging; unit test: 1 competitor wordCount=undefined + 1 wordCount=1000 → avgCompetitor=1000 (not 500); passes |
| 3 | callClaudeForComparison sends no scraped text to Claude — only system-computed numbers and booleans | VERIFIED | buildComparisonPrompt accepts CompetitorComparison (pre-computed rows of numbers/booleans) and optional IndustryResult; bodyText/title/h1/metaDescription appear only in computeCompetitorComparison (pre-computation), not in buildComparisonPrompt |
| 4 | callClaudeForComparison output is validated with ComparisonInsightSchema.safeParse() | VERIFIED | index.ts line 202: `const parsed = ComparisonInsightSchema.safeParse(toolUseBlock.input)` — safeParse used, not parse; AiOutputError thrown on failure |
| 5 | runAnalysis Step 4c is non-fatal — failure logs err.name and leaves comparisonInsight undefined | VERIFIED | analysis/index.ts lines 151-161: try/catch around computeCompetitorComparison + callClaudeForComparison; catch logs `err instanceof Error ? err.name : 'unknown'` (not message); both vars remain undefined on failure |
| 6 | comparisonInsight and competitorComparison are spread into resultPayload and persisted in JSONB | VERIFIED | analysis/index.ts lines 181-182: `...(comparisonInsight ? { comparisonInsight } : {})` and `...(competitorComparison ? { competitorComparison } : {})` in resultPayload; passed to Supabase insert at line 188 |
| 7 | All unit test describe blocks pass: ComparisonInsightSchema, avgDefined, majorityDefined, computeCompetitorComparison | VERIFIED | `npx vitest run tests/unit/comparison-insight.test.ts` → 12/12 passed, 1 test file passed |
| 8 | Results page shows 'Why Competitors Outrank You' panel with a 5-row metrics table | VERIFIED (code) | why-competitors-panel.tsx renders competitorComparison.rows.map(row => MetricTableRow); section label "Why Competitors Outrank You" confirmed in page.tsx line 346; visual rendering requires human check |
| 9 | Each table row shows user value, average competitor value, and a colored status badge (emerald=win, rose=gap, zinc=no data) | VERIFIED (code) | MetricTableRow renders formatValue(row.userValue), formatValue(row.avgCompetitor), StatusBadge; StatusBadge uses emerald-500 for true, rose-500 for false, zinc-500 for null; visual rendering requires human check |
| 10 | AI paragraph from comparisonInsight is displayed below the metrics table when present | VERIFIED (code) | why-competitors-panel.tsx lines 103-110: `{comparisonInsight?.paragraph && ...}` renders paragraph in zinc-300 with "AI Insight" label; rendering requires human check |
| 11 | Old CompetitorPanel is no longer rendered on the results page — only WhyCompetitorsPanel appears | VERIFIED | grep for "CompetitorPanel" in page.tsx → no matches; grep for "Competitor Landscape" → no matches; WhyCompetitorsPanel imported and used at lines 14, 349 |
| 12 | When all competitor metrics are null (all scrapes failed), panel shows fallback message instead of empty table | VERIFIED | why-competitors-panel.tsx: hasAnyMetric check (`rows.some(r => r.avgCompetitor !== null) ?? false`); when false, renders "Competitor metrics not available for this analysis." fallback; full null fallback also present when both competitorComparison and comparisonInsight absent |
| 13 | Component has no 'use client' directive — it is a Server Component | VERIFIED | grep "'use client'" in why-competitors-panel.tsx → no matches; file has no use client directive |

**Score:** 13/13 truths verified (automated code verification)
**Human verification items:** 4 (visual rendering, badge colors, live AI data, end-to-end pipeline)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/modules/comparison-insight/types.ts` | ComparisonInsightSchema, ComparisonInsight, MetricRow, CompetitorComparison | VERIFIED | File exists, 22 lines; exports all 4 types — Zod schema with min(50)/max(800), z.infer type, two plain interfaces |
| `src/modules/comparison-insight/index.ts` | computeCompetitorComparison, callClaudeForComparison | VERIFIED | File exists, 212 lines; exports computeCompetitorComparison, buildComparisonPrompt, callClaudeForComparison; forced tool_use with COMPARISON_TOOL_NAME; safeParse validation; AiOutputError on failure |
| `tests/unit/comparison-insight.test.ts` | 4 describe blocks, 12 tests | VERIFIED | File exists; 4 describe blocks (ComparisonInsightSchema, avgDefined helper, majorityDefined helper, computeCompetitorComparison); 12/12 tests pass |
| `src/modules/analysis/types.ts` | comparisonInsight?: ComparisonInsight, competitorComparison?: CompetitorComparison | VERIFIED | Both fields present at lines 31-32; import from comparison-insight/types at line 8 |
| `src/modules/analysis/index.ts` | Step 4c with non-fatal try/catch; resultPayload spreads | VERIFIED | Step 4c comment at line 151; try/catch at lines 155-161; both spreads at lines 181-182; guards on competitorData.competitors.length > 0 |
| `src/components/why-competitors-panel.tsx` | WhyCompetitorsPanel Server Component | VERIFIED | File exists, 122 lines; exports WhyCompetitorsPanel; no 'use client'; StatusBadge, formatValue, MetricTableRow helpers present; fallback message present |
| `src/app/dashboard/analysis/[id]/page.tsx` | WhyCompetitorsPanel replacing CompetitorPanel | VERIFIED | WhyCompetitorsPanel imported at line 14; rendered at lines 349-354 with all 3 props; CompetitorPanel fully absent; section label updated |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| src/modules/analysis/index.ts (Step 4c) | src/modules/comparison-insight/index.ts | import { computeCompetitorComparison, callClaudeForComparison } | WIRED | Line 10: import confirmed; both functions called at lines 156-157 inside non-fatal try/catch |
| src/modules/analysis/types.ts | src/modules/comparison-insight/types.ts | import type { ComparisonInsight, CompetitorComparison } | WIRED | Line 8: import confirmed; both types used as optional fields in FullAnalysisResult |
| src/app/dashboard/analysis/[id]/page.tsx | src/components/why-competitors-panel.tsx | import { WhyCompetitorsPanel } | WIRED | Line 14: import confirmed; JSX usage at lines 349-354 with competitorData, competitorComparison, comparisonInsight props |
| WhyCompetitorsPanel | src/modules/comparison-insight/types.ts | import type { ComparisonInsight, CompetitorComparison, MetricRow } | WIRED | Line 3: import confirmed; all three types used in props interface and MetricTableRow |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| why-competitors-panel.tsx | competitorComparison.rows | runAnalysis Step 4c → computeCompetitorComparison(scraped, competitorData) | Yes — real computation over SanitizedPage and CompetitorData | FLOWING |
| why-competitors-panel.tsx | comparisonInsight.paragraph | runAnalysis Step 4c → callClaudeForComparison → Claude API with forced tool_use + Zod validation | Yes — real Claude API call; Zod-validated; falls back to undefined on failure | FLOWING |
| results page | result.competitorComparison, result.comparisonInsight | Supabase JSONB result column read via `row.result as FullAnalysisResult` | Yes — data persisted by runAnalysis insert; read back from DB | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| comparison-insight unit tests (12 tests) | npx vitest run tests/unit/comparison-insight.test.ts | 12/12 passed, 1 file passed | PASS |
| Full unit suite (no regressions) | npx vitest run tests/unit/ | 153/153 passed, 12 files passed | PASS |
| TypeScript strict mode | npx tsc --noEmit | Exit 0, no output | PASS |
| No scraped text in buildComparisonPrompt | grep bodyText/title/h1/metaDescription in index.ts | Only in computeCompetitorComparison pre-computation; absent from buildComparisonPrompt body | PASS |
| CompetitorPanel absent from results page | grep CompetitorPanel in page.tsx | No matches | PASS |
| WhyCompetitorsPanel wired in results page | grep WhyCompetitorsPanel in page.tsx | 2 matches (import + JSX) | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|---------|
| COMP-04 | 11-01-PLAN, 11-02-PLAN | Analysis results page shows "Why Competitors Outrank You" panel with metrics comparison table (user vs avg competitor) for word count, FAQ, local keywords, schema markup, image alt text | SATISFIED | computeCompetitorComparison produces all 5 metric rows; WhyCompetitorsPanel renders them; results page wired |
| COMP-05 | 11-01-PLAN, 11-02-PLAN | Comparison panel includes AI-generated paragraph (2-4 sentences) explaining what competitors do better and the ranking impact | SATISFIED | callClaudeForComparison uses forced tool_use, SYSTEM_PROMPT instructs 2-4 sentences with business impact framing; paragraph rendered in WhyCompetitorsPanel; Zod min(50)/max(800) enforced |
| COMP-06 | 11-02-PLAN | Existing raw Competitor Landscape panel is replaced by the Why Competitors Outrank You panel | SATISFIED | CompetitorPanel import and usage fully removed from page.tsx; WhyCompetitorsPanel replaces it; section label updated; confirmed by grep with no matches for CompetitorPanel or "Competitor Landscape" |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| None found | — | — | — | No stubs, placeholders, TODO comments, or empty implementations detected in any phase 11 file |

### Human Verification Required

#### 1. Metrics Table Visual Rendering

**Test:** Open a results page where competitorData.competitors is non-empty (run an analysis that returns competitor data from Phase 10 pipeline)
**Expected:** "Why Competitors Outrank You" panel appears in the right column below Keyword Opportunities, with: panel header showing BarChart2 icon + title + competitor count; column header row (Metric / Your Page / Avg Competitor / Status); 5 metric rows for Word Count, FAQ Section, Local Keywords, Schema Markup, Image Alt Text
**Why human:** CSS rendering, layout proportions, and text truncation cannot be verified by static code analysis

#### 2. Status Badge Color Correctness

**Test:** Find an analysis where at least one metric has userWins=true, one has userWins=false, and one has userWins=null — inspect the badges
**Expected:** userWins=true → emerald green "OK" badge; userWins=false → rose red "Gap" badge; userWins=null → zinc gray "—" badge
**Why human:** CSS color rendering is visual; Tailwind class names are correct in code but display must be confirmed in browser

#### 3. AI Insight Paragraph Presence

**Test:** Run an analysis that successfully completes Step 4c (competitorData present + Claude call succeeds) — view results page
**Expected:** Below the metrics table, "AI Insight" label in uppercase zinc-500, followed by a 2-4 sentence paragraph in zinc-300 explaining competitive gaps in business outcome terms (not SEO jargon)
**Why human:** Paragraph content is AI-generated and conditional on live Claude API call succeeding; cannot simulate without live services

#### 4. End-to-End Pipeline Integration

**Test:** Submit a URL through the analysis pipeline where SERP query returns competitor URLs; verify the Supabase JSONB `result` column on the analyses row contains `comparisonInsight` and `competitorComparison` fields
**Expected:** `result.comparisonInsight.paragraph` is a non-empty string (50-800 chars); `result.competitorComparison.rows` is an array of 5 objects; `result.competitorComparison.competitorCount` matches the number of competitors fetched
**Why human:** Requires live Supabase, live SERP API (Phase 10), live Anthropic API — cannot verify without running services

### Gaps Summary

No gaps found. All 13 observable truths verified at code level. All 3 requirement IDs (COMP-04, COMP-05, COMP-06) are satisfied. The 4 human verification items are conditional rendering and live-service behaviors that cannot be verified programmatically — they do not indicate missing implementation but require browser/integration testing to confirm end-to-end correctness.

The `bodyText` appearance in `index.ts` (lines 62, 66) is confined to `computeCompetitorComparison` as input to `detectFaq` and `computeLocalKeywordDensity` — legitimate pre-computation. `buildComparisonPrompt` receives only the already-computed `CompetitorComparison` struct with numbers and booleans, preserving the security boundary (T-11-01 mitigated).

---

_Verified: 2026-06-02T02:30:00Z_
_Verifier: Claude (gsd-verifier)_
