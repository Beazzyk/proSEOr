---
phase: 14-industry-intelligence-v3
fixed_at: 2026-06-03T00:03:41Z
review_path: .planning/phases/14-industry-intelligence-v3/14-REVIEW.md
iteration: 1
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
---

# Phase 14: Code Review Fix Report

**Fixed at:** 2026-06-03T00:03:41Z
**Source review:** .planning/phases/14-industry-intelligence-v3/14-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 3
- Fixed: 3
- Skipped: 0

## Fixed Issues

### WR-01: `licenseNumber` listed as a required signal in FinancePlaybook

**Files modified:** `src/modules/vertical/playbooks/finance.ts`
**Commit:** 091cd83
**Applied fix:** Moved `licenseNumber` from `signals.required` to `signals.optional`. Result: `required: ['city', 'serviceType']`, `optional: ['district', 'licenseNumber']`.

---

### WR-02: `detectedEntities` populated with low-confidence industry data on `unknown` result

**Files modified:** `src/modules/vertical/detect.ts`
**Commit:** 86b4e7a
**Applied fix:** In the `finalBest.confidence < 0.60` early-exit branch, replaced the conditional `finalBest ? extractEntities(page, finalBest.industry) : {}` with an unconditional `{}`. Callers receiving `industry: 'unknown'` now always receive an empty entity object.

---

### WR-03 + IN-02: URL-encoded city names missed by `extractCityFromText(url)` + variable shadowing

**Files modified:** `src/modules/vertical/entities.ts`
**Commit:** 81304bb
**Applied fix:** In `extractRealEstateEntities`, `decodeURIComponent(url)` is now captured into `urlDecoded` (without `.toLowerCase()`) and passed to `extractCityFromText(urlDecoded)` so the mixed-case regex can match Polish city names in percent-encoded URLs. A separate `urlDecodedLower` variable is created for the fallback `includes()` loop. The loop variable was renamed from `city` to `knownCity` to eliminate the `no-shadow` lint warning (IN-02, tightly coupled to the same block).

---

_Fixed: 2026-06-03T00:03:41Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
