---
phase: 08-ai-content-generator
fixed_at: 2026-05-31T23:27:00Z
review_path: .planning/phases/08-ai-content-generator/08-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 8: Code Review Fix Report

**Fixed at:** 2026-05-31T23:27:00Z
**Source review:** .planning/phases/08-ai-content-generator/08-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (CR-01, WR-01, WR-02, WR-03, WR-04)
- Fixed: 5
- Skipped: 0

## Fixed Issues

### CR-01: No usage limit check before calling Claude in `/api/generate-content`

**Files modified:** `src/app/api/generate-content/route.ts`
**Commit:** a280979
**Applied fix:** Added a quota check before `callClaudeForContent` is invoked. The handler queries `subscriptions` to determine tier; free-tier users have their `usage_tracking.analysis_count` for the current month checked against a `FREE_TIER_MONTHLY_LIMIT` of 10. If the limit is reached, a 402 `QUOTA_EXCEEDED` response is returned before any Claude API call is made. Paid users bypass the check entirely.

Note: The reviewer's suggested `increment_usage_if_allowed` RPC does not exist in the schema (no Upstash installed either). The applied fix uses a read-only quota guard consistent with the existing `usage_tracking` table. Atomic increment for content generation usage tracking remains a Phase 5 billing concern.

---

### WR-01: Competitor URL and H2 content written outside `<untrusted_content>` fence

**Files modified:** `src/modules/content-generator/index.ts`
**Commit:** 2681bf8
**Applied fix:** Moved the competitor H2 section from outside the fence to inside the `<untrusted_content>` block. The fence now wraps both the page's own scraped data (title, H1, body excerpt) and the competitor H2s from external pages. The trusted context block (industry, score, inferred keyword) remains outside the fence unchanged.

---

### WR-02: `buildContentPrompt` inserts unescaped `inferredKeyword` into generic FAQ seeds

**Files modified:** `src/modules/content-generator/index.ts`, `tests/unit/content-generator.test.ts`
**Commit:** 090b857
**Applied fix:** Replaced the three interpolated `- What is ${topic}...` seed lines with static template strings that contain no scraped data. Updated the corresponding unit test assertion (which checked `prompt.contains('generic topic')`) to check for the new static seed text `'What is this service and how does it work?'`. All 101 unit tests pass with this change.

---

### WR-03: Unhandled case when `response.content` is empty in `callClaudeForContent`

**Files modified:** `src/modules/content-generator/index.ts`
**Commit:** 4a0cca9
**Applied fix:** Before throwing on missing tool_use block, the `stop_reason` from the Anthropic response is now logged via `console.error` for operator visibility. The thrown `AiOutputError` now uses the `MAX_TOKENS` error code when `stop_reason === 'max_tokens'`, and `NO_TOOL_USE` for all other cases, enabling downstream error handling to distinguish truncation from other failures.

---

### WR-04: `row.result` cast to `FullAnalysisResult` with no runtime validation

**Files modified:** `src/app/api/generate-content/route.ts`
**Commit:** 417f9fa
**Applied fix:** Added a narrow structural guard before the `as FullAnalysisResult` assertion: checks that `row.result` is a non-null object containing the `extractedElements` key. If validation fails, returns a 422 `CORRUPT_RESULT` response with a user-facing message to re-run the analysis. An error is logged with the analysis ID for debugging.

---

_Fixed: 2026-05-31T23:27:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
