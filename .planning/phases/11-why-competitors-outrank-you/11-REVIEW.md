---
phase: 11-why-competitors-outrank-you
reviewed: 2026-06-02T00:24:39Z
depth: standard
files_reviewed: 7
files_reviewed_list:
  - src/modules/comparison-insight/types.ts
  - src/modules/comparison-insight/index.ts
  - tests/unit/comparison-insight.test.ts
  - src/modules/analysis/types.ts
  - src/modules/analysis/index.ts
  - src/components/why-competitors-panel.tsx
  - src/app/dashboard/analysis/[id]/page.tsx
findings:
  critical: 0
  warning: 3
  info: 3
  total: 6
status: issues_found
---

# Phase 11: Code Review Report

**Reviewed:** 2026-06-02T00:24:39Z
**Depth:** standard
**Files Reviewed:** 7
**Status:** issues_found

## Summary

Phase 11 introduces the "Why Competitors Outrank You" feature: a `comparison-insight` module that computes a metric comparison table, calls Claude for a plain-language paragraph, and renders the results in a new panel on the analysis detail page.

The security posture is solid. The system prompt is fully static, scraped content is not interpolated into it, the prompt correctly wraps untrusted data in `<untrusted_content>` tags (by design, not used here since all user-message content is system-computed numbers), and all Claude output is validated with Zod. The `callClaudeForComparison` call chain follows the established forced `tool_use` pattern.

Three warnings were found — two are correctness issues in `analysis/index.ts` and one is a type-safety issue in the same file. Three info items relate to error handling verbosity, a misleading error log, and a type assertion in the page component.

## Warnings

### WR-01: Error catch logs `err.name` instead of `err.message` — failure reason silently lost

**File:** `src/modules/analysis/index.ts:159`
**Issue:** The catch block for the competitor comparison step logs `err instanceof Error ? err.name : 'unknown'` instead of `err.message`. `err.name` for an `AiOutputError` is always the string `"AiOutputError"` — the actual failure reason (e.g. `"Competitor comparison failed Zod validation: ..."`, `"Competitor comparison generation timed out."`) is never written to the log. This makes production debugging of comparison failures impossible without reproducing the exact call.

Compare the pattern used correctly in all other non-fatal catch blocks on lines 89, 105, 117, 148:
```typescript
console.error('[analysis] X failed:', err instanceof Error ? err.message : err);
```

**Fix:**
```typescript
// line 159 — was: err instanceof Error ? err.name : 'unknown'
console.error('[analysis] Competitor comparison failed:', err instanceof Error ? err.message : err);
```

---

### WR-02: `numericWins` 15% tolerance not applied symmetrically — false "gap" for equal values when avg rounds up

**File:** `src/modules/comparison-insight/index.ts:79-82`
**Issue:** `numericWins` returns `user >= avg * 0.85`, which correctly allows the user to be up to 15% below the average before flagging a gap. However, when `userImageAltCount` is computed as `total - missingAlt - emptyAlt` (line 64) and `avgImageAlt` is a float that rounds to the same integer (line 119), a user value of, say, 10 against a rounded avg of 10 passes correctly. The concern is the `Image Alt Text` row specifically: the user value is an integer count but the competitor average is a float (`avgDefined` returns a raw float, not rounded). The display rounds it (`Math.round(avgImageAlt)`), but the `numericWins` comparison on line 121 uses the raw unrounded `avgImageAlt`. This is inconsistent — the "Avg Competitor" value shown in the UI may read `10` while internally the comparison uses `10.4`, making a user value of `10` trigger `10 >= 10.4 * 0.85 = 8.84` (passes, OK) — this particular direction is safe. However if the rounded display shows `11` but raw is `10.5`, a user with `10` images gets `10 >= 10.5 * 0.85 = 8.925` (also passes). The actual risk is the reverse: the `Local Keywords` row (line 107) applies `toFixed(2)` to both values before storing them, then passes the rounded user value to `numericWins` — but `avgLocalDensity` used in `numericWins` on line 108 is the raw unrounded float. This creates an inconsistency where the displayed "Avg Competitor" percentage may differ from the value used to compute the gap status by up to 0.005%. While unlikely to produce wrong results in practice, it violates the principle that "what you see is what was compared."

**Fix:** Compute the rounded avg before both display and comparison:
```typescript
// For Image Alt Text row — round once, use for both display and comparison
const roundedAvgImageAlt = avgImageAlt !== null ? Math.round(avgImageAlt) : null;
{
  metric: 'Image Alt Text',
  userValue: userImageAltCount,
  avgCompetitor: roundedAvgImageAlt,
  unit: 'count',
  userWins: numericWins(userImageAltCount, roundedAvgImageAlt),
},

// For Local Keywords row — parse once, use for both display and comparison
const roundedAvgLocalDensity = avgLocalDensity !== null
  ? parseFloat(avgLocalDensity.toFixed(2))
  : null;
const roundedUserLocalDensity = parseFloat(userLocalDensity.toFixed(2));
{
  metric: 'Local Keywords',
  userValue: roundedUserLocalDensity,
  avgCompetitor: roundedAvgLocalDensity,
  unit: '%',
  userWins: numericWins(roundedUserLocalDensity, roundedAvgLocalDensity),
},
```

---

### WR-03: `as` type assertions bypass type safety when reading `result` from the database

**File:** `src/app/dashboard/analysis/[id]/page.tsx:64, 296, 351-354`
**Issue:** The database row's `result` column is cast with `as FullAnalysisResult` on line 64 with no runtime validation. Subsequent casts on lines 351–354 (`result.competitorData as CompetitorData`, `result.competitorComparison as CompetitorComparison | undefined`, `result.comparisonInsight as ComparisonInsight | undefined`) compound this. If a DB row was written by an older version of the code that did not include the Phase 11 fields, `result.competitorComparison` will be `undefined` which is handled correctly by the optional-chaining guards. However `result.competitorData as CompetitorData` on line 351 asserts a non-nullable type while the guard on line 343 only protects against `competitors.length === 0` — if the DB row has `competitorData: null` (older row, no competitor fetch) this assertion would silently produce `null as CompetitorData` and crash at `competitorData.competitors.length` inside `WhyCompetitorsPanel` on line 56 if the guard on line 343 somehow evaluates truthy for a different reason.

Note: the outer guard `(result.competitorData?.competitors?.length ?? 0) > 0` on line 343 does protect against null at runtime. But the `as CompetitorData` on line 351 then widens back to a non-nullable type, which TypeScript should have prevented if the field were typed as `CompetitorData | undefined` (which it is in `FullAnalysisResult`). The assertion silences a valid compiler complaint.

**Fix:** Pass the optional field directly; the `WhyCompetitorsPanel` `Props` type accepts `competitorData: CompetitorData` as required, so the guard should assert narrowing rather than casting:
```typescript
// Replace lines 349-355 with:
{result.competitorData && result.competitorData.competitors.length > 0 && (
  <div>
    <div className="flex items-center gap-2 mb-4">
      <div className="text-[13px] font-semibold text-zinc-100">Why Competitors Outrank You</div>
      <div className="flex-1 h-px bg-white/[0.05]" />
    </div>
    <WhyCompetitorsPanel
      competitorData={result.competitorData}
      competitorComparison={result.competitorComparison}
      comparisonInsight={result.comparisonInsight}
    />
  </div>
)}
```
TypeScript will narrow `result.competitorData` to `CompetitorData` (non-nullable) inside the `&&` guard without needing `as`.

## Info

### IN-01: `buildComparisonPrompt` leaks the internal tool name into the user message

**File:** `src/modules/comparison-insight/index.ts:151`
**Issue:** The last line of the user message is:
```
Write a 2–4 sentence paragraph using the generate_competitor_insight tool.
```
The tool name `generate_competitor_insight` is an implementation detail. If this tool name changes, the prompt must also change. Additionally, phrasing like "using the generate_competitor_insight tool" is jargon that does not improve Claude's output quality — the `tool_choice: { type: 'tool', name: ... }` already forces Claude to use the tool. The instruction is redundant and couples the prompt text to the tool identifier.

**Fix:**
```typescript
lines.push('Write a 2–4 sentence paragraph describing the key competitive gaps and their business impact.');
```

---

### IN-02: Test for `majorityDefined` with exactly 50/50 split is not covered

**File:** `tests/unit/comparison-insight.test.ts:141-183`
**Issue:** The `majorityDefined` function uses a strict majority: `valid.filter(Boolean).length > valid.length / 2`. For an even number of competitors (e.g. 2 with one `true` and one `false`), `1 > 2/2 = 1` evaluates to `false` — the result is `false` even though the split is exactly even. This edge case (tie = false) is not tested, and the behavior may surprise callers who expect a tie to return `null` (as numeric averaging would with 0-value issue) or `true`. If the intent is "tie = false competitor majority = no gap" that is reasonable, but it should be documented and tested explicitly.

**Fix:** Add a test:
```typescript
it('returns false when hasFaq is exactly 50/50 (tie does not count as majority)', () => {
  const competitorData = makeCompetitorData([
    { hasFaq: true },
    { hasFaq: false },
  ]);
  const scraped = makeScrapedPage();
  const result = computeCompetitorComparison(scraped, competitorData);
  const faqRow = result.rows.find((r: MetricRow) => r.metric === 'FAQ Section');
  // Tie (1/2 = 50%) is not a strict majority — result is false, not true
  expect(faqRow?.avgCompetitor).toBe(false);
});
```

---

### IN-03: `WhyCompetitorsPanel` renders no fallback when `competitorComparison` is present but all rows have `null` avgCompetitor and no `comparisonInsight`

**File:** `src/components/why-competitors-panel.tsx:88-99, 112-119`
**Issue:** When `competitorComparison` is present but `hasAnyMetric` is `false` (all competitor fields were undefined due to scrape failures), the component renders the table header columns but then shows the fallback "Competitor metrics not available" paragraph — the table header ("Metric / Your Page / Avg Competitor / Status") is still rendered but has no rows. Then if `comparisonInsight` is also absent, the bottom fallback (lines 112-119) is NOT rendered because `!competitorComparison` is `false`. The user sees only: the panel header + empty column headers + "Competitor metrics not available for this analysis." with no AI insight paragraph. This is acceptable UX but the bottom fallback's guard condition is misleading — it fires only when `competitorComparison` is entirely absent, not when it is present-but-empty. This may become confusing if the fallback message is later updated.

**Fix:** No code change required, but add a comment to clarify the guard intent:
```tsx
{/* Bottom fallback: only shown when BOTH table and AI paragraph are absent.
    When competitorComparison is present but all-null, the table section above
    shows its own "not available" message; this block is intentionally skipped. */}
{!competitorComparison && !comparisonInsight && (
  <div className="px-5 py-4">
    <p className="text-[12.5px] text-zinc-500">
      Competitor comparison data not available for this analysis.
    </p>
  </div>
)}
```

---

_Reviewed: 2026-06-02T00:24:39Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
