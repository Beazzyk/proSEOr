---
phase: 14-industry-intelligence-v3
reviewed: 2026-06-02T00:00:00Z
depth: standard
files_reviewed: 11
files_reviewed_list:
  - src/modules/vertical/playbooks/education.ts
  - src/modules/vertical/playbooks/finance.ts
  - src/modules/vertical/types.ts
  - src/modules/vertical/detect.ts
  - src/modules/vertical/playbooks/local-service.ts
  - src/modules/action-plan/index.ts
  - src/modules/vertical/entities.ts
  - src/modules/vertical/index.ts
  - tests/unit/vertical-detect.test.ts
  - tests/unit/vertical-entities.test.ts
  - tests/unit/action-plan.test.ts
findings:
  critical: 0
  warning: 3
  info: 3
  total: 6
status: issues_found
---

# Phase 14: Code Review Report

**Reviewed:** 2026-06-02T00:00:00Z
**Depth:** standard
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Phase 14 adds education and finance industry playbooks, local-service subtype dispatch (dental/salon/plumbing), and benchmark injection for the two new verticals. The implementation is architecturally sound and follows existing patterns correctly. Security posture is good: untrusted content is fenced in `<untrusted_content>` tags, Claude output is Zod-validated, and the Haiku fallback classifier does not leak scraped content into the system prompt beyond the title/H1 already sanitized at parse time.

Three warnings were found — one logic bug in the finance playbook's `signals.required` definition, one inconsistency where low-confidence entity extraction populates `detectedEntities` on an `unknown` result, and one URL-encoding inconsistency in city extraction from URLs. Three info items cover a misleading comment, a variable shadowing instance, and the top-level SDK client instantiation pattern.

---

## Warnings

### WR-01: `licenseNumber` listed as a required signal in FinancePlaybook

**File:** `src/modules/vertical/playbooks/finance.ts:7`

**Issue:** `signals.required` includes `'licenseNumber'`. Most finance service pages (bookkeeping firms, tax advisors, insurance agents) will not expose their KNF license number in page text. Treating it as a required signal means the playbook's required-signal coverage will virtually always be incomplete for real pages, which may incorrectly reduce confidence scores or trigger missing-entity warnings downstream if callers enforce required signals.

**Fix:** Move `licenseNumber` to `signals.optional`:
```typescript
signals: {
  required: ['city', 'serviceType'],
  optional: ['district', 'licenseNumber'],
},
```

---

### WR-02: `detectedEntities` populated with low-confidence industry data on `unknown` result

**File:** `src/modules/vertical/detect.ts:369-375`

**Issue:** When no signal reaches the 0.60 threshold, the code returns `industry: 'unknown'` but still calls `extractEntities(page, finalBest.industry)` when a sub-threshold signal exists. A caller receiving `industry: 'unknown'` has no reason to trust the entities, yet they will receive non-empty `detectedEntities` derived from a speculative classification (e.g., `RealEstateEntities` with a guessed city when confidence was 0.45). This breaks the semantic contract of the `unknown` industry.

**Fix:** Always return an empty entity object when the result is `unknown`:
```typescript
if (!finalBest || finalBest.confidence < 0.60) {
  return {
    industry: 'unknown',
    confidence: finalBest?.confidence ?? 0,
    detectedEntities: {},
    location: undefined,
  };
}
```

---

### WR-03: URL-encoded city names missed by `extractCityFromText(url)` but caught by the loop

**File:** `src/modules/vertical/entities.ts:114`

**Issue:** In `extractRealEstateEntities`, the URL-fallback block first calls `extractCityFromText(url)` passing the **raw** (non-decoded) URL. For URLs containing percent-encoded Polish characters such as `Krak%C3%B3w`, the regex in `extractCityFromText` will not match because it builds a pattern from the unencoded city names (e.g., `Kraków`). The decoded string `urlDecoded` is only applied in the fallback `for` loop on line 119. As a result, `extractCityFromText(url)` on line 114 is effectively dead for any URL with non-ASCII city characters, and the code silently falls through to the loop.

**Fix:** Pass the decoded URL to `extractCityFromText` so both code paths operate on the same normalised string:
```typescript
if (!result.city) {
  const urlDecoded = decodeURIComponent(url).toLowerCase();
  const cityFromUrl = extractCityFromText(urlDecoded); // was: extractCityFromText(url)
  if (cityFromUrl) result.city = cityFromUrl;
  else {
    for (const city of KNOWN_CITIES) {
      if (urlDecoded.includes(city.toLowerCase())) {
        result.city = city;
        break;
      }
    }
  }
}
```

Note: `extractCityFromText` is case-sensitive in its regex (no `i` flag on the word-boundary pattern). Ensure the regex handles lowercased input or pass the original decoded (but not lowercased) URL to preserve city name casing for the match.

---

## Info

### IN-01: Misleading comment on Tier 1 early-exit in `detectIndustry`

**File:** `src/modules/vertical/detect.ts:336`

**Issue:** The comment reads `// Early exit after tier 1+2 if confidence >= 0.60`, but at that point in the code only the tier-1 schema signal has been evaluated — the tier-2 URL signal has not yet been pushed to `signals`. The comment implies both signals are considered before this exit, which is incorrect. The logic itself is sound (an 0.95-confidence schema hit should exit immediately), but the comment will mislead future contributors.

**Fix:** Correct the comment:
```typescript
// Early exit after tier 1 (schema.org) if high-confidence match found
const afterTier1 = getBestSignal(signals);
```

---

### IN-02: Variable shadowing — `city` loop variable in `extractRealEstateEntities`

**File:** `src/modules/vertical/entities.ts:118`

**Issue:** `const city = extractCityFromText(text)` is declared at function scope on line 98. Inside the `else` block on line 118, `for (const city of KNOWN_CITIES)` introduces a block-scoped `city` that shadows the outer binding. While the semantics are correct (the inner `city` is a loop iteration variable, not the same value), this pattern is flagged by the `no-shadow` ESLint rule and makes the code harder to follow.

**Fix:** Rename the loop variable:
```typescript
for (const knownCity of KNOWN_CITIES) {
  if (urlDecoded.includes(knownCity.toLowerCase())) {
    result.city = knownCity;
    break;
  }
}
```

---

### IN-03: Top-level Anthropic SDK client instantiation at module load

**File:** `src/modules/vertical/detect.ts:20`, `src/modules/action-plan/index.ts:15`

**Issue:** Both modules instantiate `new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })` at the module's top level. If `ANTHROPIC_API_KEY` is absent (e.g., in test environments without the env var set), the SDK silently accepts `undefined` as the key and only throws at the first actual API call. This pattern is consistent across the codebase (not new to phase 14), but it means misconfigured environments fail late rather than early. The Anthropic SDK mock in the test files works around this, so tests pass regardless.

**Fix:** No immediate change required in phase 14 (this is a pre-existing pattern). Consider lazy initialisation or a startup check in a future hardening phase:
```typescript
function getHaikuClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY environment variable is not set.');
  }
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}
```

---

_Reviewed: 2026-06-02T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
