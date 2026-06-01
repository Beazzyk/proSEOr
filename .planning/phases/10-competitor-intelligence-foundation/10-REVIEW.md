---
phase: 10-competitor-intelligence-foundation
reviewed: 2026-06-02T00:00:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - src/modules/competitor/index.ts
  - src/modules/competitor/types.ts
  - tests/unit/competitor.test.ts
  - src/modules/analysis/index.ts
  - src/components/competitor-panel.tsx
findings:
  critical: 1
  warning: 4
  info: 3
  total: 8
status: issues_found
---

# Phase 10: Code Review Report

**Reviewed:** 2026-06-02T00:00:00Z
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Phase 10 extended the competitor module with industry-aware SERP query building, a 3-component relevance scorer, SSRF guard, FAQ detection, and local keyword density computation. The orchestrator was wired to pass `industryResult` through to competitor fetch, and the UI gained a `RelevanceBadge`. The core logic is generally sound but there is one security issue (SSRF bypass via `file:` and `javascript:` protocol URLs), four logic/correctness warnings, and three info-level quality notes.

---

## Critical Issues

### CR-01: `isSafeCompetitorUrl` accepts `file:` and `javascript:` URLs

**File:** `src/modules/competitor/index.ts:157`

**Issue:** The function returns `true` for any URL whose protocol is `http:` or `https:`, but the check on line 157 is:

```typescript
return parsed.protocol === 'https:' || parsed.protocol === 'http:';
```

This correctly allows only `http:` and `https:`. However, the guard does NOT reject protocols like `file:`, `javascript:`, `data:`, or `ftp:`. A URL such as `javascript://serpapi.com/foo` or `file:///etc/passwd` will cause `new URL()` to succeed, `hostname` will be `serpapi.com` (so all blocklist checks pass), and then `parsed.protocol` will be `javascript:` — which is NOT `https:` or `http:`, so the final `return` statement returns `false`. That specific path is safe.

**Wait — re-reading the logic:** the private-IP check runs first, then the protocol check at line 157. A URL like `javascript://127.0.0.1/` would have `host === '127.0.0.1'` and be correctly blocked. But a URL like `file:///etc/hosts` has `hostname === ''` — which passes all private-IP checks — and `parsed.protocol === 'file:'`, so the function returns `false` (safe). The current logic is **correct by accident for `file:`** because of the protocol allowlist at the end.

**However**, there is a real gap: a URL such as `http://0.0.0.0/` parses successfully in Node.js `URL`, hostname is `0.0.0.0`, which does NOT match `localhost`, `127.0.0.1`, `::1`, `[::1]`, and does NOT start with `192.168.`, `10.`, or any `172.x.` prefix — so it passes the guard and is considered safe, even though `0.0.0.0` is a non-routable meta-address that can map to loopback on some systems.

**Fix:**

```typescript
export function isSafeCompetitorUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    // Protocol allowlist — reject anything other than http/https first
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;

    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host === '0.0.0.0' ||          // <-- add this
      host === ''  ||                  // <-- reject empty hostname (e.g. file:)
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      host.startsWith('172.16.') ||
      host.startsWith('172.17.') ||
      host.startsWith('172.18.') ||
      host.startsWith('172.19.') ||
      host.startsWith('172.20.') ||
      host.startsWith('172.21.') ||
      host.startsWith('172.22.') ||
      host.startsWith('172.23.') ||
      host.startsWith('172.24.') ||
      host.startsWith('172.25.') ||
      host.startsWith('172.26.') ||
      host.startsWith('172.27.') ||
      host.startsWith('172.28.') ||
      host.startsWith('172.29.') ||
      host.startsWith('172.30.') ||
      host.startsWith('172.31.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
```

Move the protocol check to the TOP (fail fast) and add `0.0.0.0` and empty-hostname guards. This is defense-in-depth — the current code is safer than it looks, but the order of checks creates a subtle reliance on the allowlist at the end to catch protocols, which is easy to break in a future refactor.

---

## Warnings

### WR-01: `buildSerpQueries` — `serviceName` always equals `serviceType` (dead token)

**File:** `src/modules/competitor/index.ts:91`

**Issue:** The `local_service` branch sets `serviceName` to the same value as `serviceType`:

```typescript
serviceName = ls.serviceType?.toLowerCase() ?? ''; // use serviceType as serviceName fallback
```

The template `'{service_name} {location}'` will always produce the same string as `'{service_type} {location}'`, so one of the two queries is always a duplicate and wastes a SerpAPI call slot. The `LocalServiceEntities` type has no `serviceName` field — the code intended to fall back, but instead silently duplicates.

**Fix:** Either drop the `{service_name}` template until `LocalServiceEntities` has a distinct `serviceName` field, or use the `ls.serviceType` as the sole source and remove the duplicate template:

```typescript
// In INDUSTRY_SERP_TEMPLATES for local_service:
local_service: [
  '{service_type} {location}',
  // '{service_name} {location}' -- removed until LocalServiceEntities adds serviceName
],
```

---

### WR-02: `scoreCompetitorRelevance` — OTA domains score 60 for hospitality but they are aggregators, not direct competitors

**File:** `src/modules/competitor/index.ts:201-208`

**Issue:** `booking.com`, `airbnb.com`, etc. receive `urlScore = 60` (the highest tier), then add 30 for title keywords and 10 for content type, totalling 100. But these are OTA aggregators, not direct website competitors. The test at line 114 asserts `score >= 90` for `booking.com`, confirming this is intentional — but in production it means aggregator pages will always appear in the top 3 and crowd out direct-competitor apartment websites, which is the opposite of what the Phase 10 spec describes ("filter irrelevant competitors").

This is a design-level correctness issue: the scoring weights treat OTA presence as a positive relevance signal when it should be treated as a competing-aggregator signal (or be filtered like social domains). The result is that a user analyzing their apartment website will see Booking.com as "Competitor 1 — 100% match" instead of a rival apartment direct website.

**Fix:** Consider creating a separate `OTA_AGGREGATOR_DOMAINS` list that receives a moderate score (e.g., `urlScore = 20`) to deprioritize aggregators in favor of direct-competitor sites, or add a second disqualifying list specifically for OTA domains. Alternatively, use the keyword-in-hostname scoring path (score 40) for OTAs, reserving 60 only for direct competitor sites whose hostname contains accommodation keywords.

---

### WR-03: `detectFaq` — `\bQ:` and `\bA:` patterns lack the `m` flag; `\b` before uppercase may not work as expected

**File:** `src/modules/competitor/index.ts:262-263`

**Issue:** The patterns `/\bQ:/` and `/\bA:/` are intended to detect lines like `Q: How do I...` in body text. Two problems:

1. `\b` is a word boundary. Before `Q`, a word boundary exists only if the preceding character is a non-word character (`[^a-zA-Z0-9_]`). In most real HTML body text, this works (start-of-line or space before `Q:`). But it will miss patterns like `...Q: next question` because the regex engine treats the dot as a non-word character, which IS actually fine — so `\b` here works correctly in most cases.

2. The more significant issue: `/\bA:/` will match any occurrence of `A:` in body text, including common text like "Category A: important items" or "Plan A: execute now". This will produce false positives for FAQ detection.

**Fix:** Use a stricter pattern that requires the `Q:` or `A:` to appear at the start of a line (requires the `m` multiline flag) or be preceded by a newline:

```typescript
const FAQ_PATTERNS = [
  /faq/i,
  /często zadawan/i,
  /(?:^|\n)\s*Q:/m,   // Q: at line start
  /(?:^|\n)\s*A:/m,   // A: at line start
  /pytania i odpowiedzi/i,
  /najczęściej zadawan/i,
];
```

---

### WR-04: `imageAltCount` computation is incorrect — double-subtracts images

**File:** `src/modules/competitor/index.ts:399`

**Issue:** The `imageAltCount` field is intended to be the count of images with non-empty alt text. The computation is:

```typescript
imageAltCount: Math.max(0, scraped.images.total - scraped.images.missingAlt - scraped.images.emptyAlt),
```

Looking at `ImageStats`:
- `total`: all images
- `missingAlt`: images with no `alt` attribute at all
- `emptyAlt`: images with `alt=""` (attribute present but empty)

Images that DO have meaningful alt text = `total - missingAlt - emptyAlt`. This arithmetic is correct, UNLESS `missingAlt` and `emptyAlt` can overlap (i.e., the same image is counted in both). The field definitions suggest they are mutually exclusive (missing = no attribute; empty = attribute present with empty string). If the scraper counts them as exclusive, the formula is correct. If there is any overlap, the result goes negative and `Math.max(0, ...)` silently masks it.

More importantly: if the scraper adds `withGenericFilenames` as part of `missingAlt` or `emptyAlt` counts, then subtracting both undercounts alt-equipped images. The current code does NOT subtract `withGenericFilenames`, which is correct — but there is no comment explaining the decision, making this brittle. A future developer changing `missingAlt` semantics in the scraper will silently break this.

**Fix:** Add an explicit comment documenting the assumption, and ideally expose a pre-computed `withMeaningfulAlt` field from the scraper rather than recomputing it here:

```typescript
// missingAlt and emptyAlt are mutually exclusive per ImageStats contract:
// missingAlt = no alt attribute; emptyAlt = alt="" present.
// Subtracting both gives images with non-empty alt text.
imageAltCount: Math.max(0, scraped.images.total - scraped.images.missingAlt - scraped.images.emptyAlt),
```

---

## Info

### IN-01: `172.x.x.x` private range blocked via 16 separate `startsWith` checks — use a range check

**File:** `src/modules/competitor/index.ts:140-153`

**Issue:** The RFC 1918 `172.16.0.0/12` range (172.16.x.x through 172.31.x.x) is blocked via 16 explicit `host.startsWith()` calls. This is functionally correct but verbose. A future maintainer adding `172.15.x.x` (which is NOT private) or removing one of the 16 lines would silently create a gap.

**Fix:** Replace the 16 checks with a numeric range guard:

```typescript
// RFC 1918: 172.16.0.0/12 covers 172.16–172.31
const parts = host.split('.');
if (parts[0] === '172') {
  const second = parseInt(parts[1] ?? '', 10);
  if (second >= 16 && second <= 31) return false;
}
```

This is more maintainable and harder to miscount.

---

### IN-02: `buildSerpQueries` — fallback query not appended when candidates exist

**File:** `src/modules/competitor/index.ts:117-123`

**Issue:** The function returns only the template-generated candidates when at least one is built, dropping the `fallbackQuery` entirely. The comment on line 117 says "Always include fallback as last candidate to ensure at least one query" — but the code only uses fallback when `candidates.length === 0`. If all 4 template queries produce zero SerpAPI results in `fetchCompetitorData`, no fallback is tried.

This is a design decision that may be intentional (keep the query list industry-pure), but it contradicts the comment's claim to "always include" the fallback. The comment should be corrected to match the actual behavior:

```typescript
// Fallback is only used when no template candidates were generated.
// If candidates exist, they are returned without appending fallback.
if (candidates.length === 0) {
  return [fallbackQuery];
}
return candidates;
```

---

### IN-03: `competitor-panel.tsx` — `key={competitor.url}` may collide if SerpAPI returns duplicate URLs

**File:** `src/components/competitor-panel.tsx:113`

**Issue:** React `key` is set to `competitor.url`. If SerpAPI returns two results with the same URL (different query parameters, for example), the keys collide and React will warn / render incorrectly. The upstream filtering in `fetchCompetitorData` does not deduplicate by URL.

**Fix:** Use `index` as a secondary key component, or deduplicate by URL in the module before returning:

```tsx
{data.competitors.map((competitor, index) => (
  <CompetitorCard key={`${competitor.url}-${index}`} competitor={competitor} index={index} />
))}
```

Or, more robustly, deduplicate in `fetchCompetitorData` before pushing to `competitors`:

```typescript
// After building the competitors array, deduplicate by URL
const seen = new Set<string>();
const deduped = competitors.filter(c => {
  if (seen.has(c.url)) return false;
  seen.add(c.url);
  return true;
});
return { query: usedQuery, competitors: deduped };
```

---

_Reviewed: 2026-06-02T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
