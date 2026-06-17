# Phase 10: Competitor Intelligence Foundation - Pattern Map

**Mapped:** 2026-06-01
**Files analyzed:** 4 modified files + 1 new test file
**Analogs found:** 4 / 4

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/modules/competitor/index.ts` | service | request-response + batch | `src/modules/competitor/index.ts` (self — extended) | self-extension |
| `src/modules/competitor/types.ts` | model | transform | `src/modules/vertical/types.ts` | role-match (interface extension) |
| `src/modules/vertical/playbooks/hospitality.ts` | config | transform | `src/modules/vertical/playbooks/real-estate.ts` | exact |
| `src/modules/analysis/index.ts` | service/orchestrator | request-response | `src/modules/analysis/index.ts` (self — extended) | self-extension |
| `tests/unit/competitor.test.ts` | test | — | `tests/unit/vertical-detect.test.ts` | role-match |

---

## Pattern Assignments

### `src/modules/competitor/types.ts` (model — interface extension)

**Analog:** `src/modules/vertical/types.ts`

**Pattern:** Extend an existing interface with optional fields. All new Phase 10 fields are optional so old persisted JSONB rows without them still deserialize without crashes.

**Current interface** (`src/modules/competitor/types.ts` lines 1–12, full file):
```typescript
export interface CompetitorSnapshot {
  url: string;
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[]; // up to 8, per D-03
}

export interface CompetitorData {
  query: string; // the SERP query used for discovery
  competitors: CompetitorSnapshot[]; // always ≤ 3, per D-02
}
```

**Extension target** (from CONTEXT.md decisions + RESEARCH.md code examples):
```typescript
export interface CompetitorSnapshot {
  // Existing fields (Phase 7) — unchanged
  url: string;
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[]; // up to 8, per D-03

  // New fields (Phase 10) — all optional for backward compatibility
  relevanceScore: number;        // 0–100; required once scored
  wordCount?: number;            // body text word count (sampled — scraper caps at ~8k chars)
  hasFaq?: boolean;              // FAQ section detected by heading/text patterns
  schemaMarkupPresent?: boolean; // any JSON-LD @type found
  imageAltCount?: number;        // images with non-empty alt text
  h2Count?: number;              // number of H2s (capped at 10 by scraper)
  localKeywordDensity?: number;  // 0.0–100.0 — location occurrences / wordCount × 100
}
```

**Pattern for `relevanceScore`:** Required (not optional) because every snapshot that flows through Phase 10 will have been scored. Old snapshots from DB don't flow through the new code — they are read by the UI, which must render gracefully. Use `snapshot.relevanceScore ?? 0` in the UI (deferred to Phase 11).

---

### `src/modules/competitor/index.ts` (service — extended in-place)

**Analog:** `src/modules/action-plan/index.ts` (how `callClaudeForActionPlan` was added to an existing module without breaking the export contract)

**Sub-pattern 1 — Module structure: private helpers + one exported function**

The existing file (`src/modules/competitor/index.ts` lines 1–95, full file) already defines the pattern: private type declarations at top, private helpers (`trunc`), single exported async function. Phase 10 adds three private helpers and widens the exported function signature.

**Imports pattern** (lines 1–5, existing):
```typescript
import { fetchAndParse, isScraperError } from '../scraper/index';
import { sanitizeText } from '../scraper/sanitize';
import type { CompetitorSnapshot, CompetitorData } from './types';
```

Phase 10 adds one import:
```typescript
import type { IndustryResult, Industry } from '../vertical/types';
```

**Signature extension pattern** — copy from how `callClaudeForActionPlan` in `action-plan/index.ts` (line 146) takes a typed parameter:
```typescript
// BEFORE (analysis/index.ts line 100):
competitorData = await fetchCompetitorData(serpQuery, userId);

// AFTER: add optional third parameter — fallback path unchanged
export async function fetchCompetitorData(
  fallbackQuery: string,
  _userId: string,
  industryResult?: IndustryResult,
): Promise<CompetitorData | undefined>
```

**Sub-pattern 2 — Non-fatal continue-on-error loop**

The existing scrape loop (`src/modules/competitor/index.ts` lines 69–87) is the canonical pattern for non-fatal per-competitor handling. Deep scrape and relevance scoring follow the same pattern:

```typescript
// EXISTING pattern (lines 69–87) — copy structure for body scrape loop:
for (const competitorUrl of competitorUrls) {
  const scraped = await fetchAndParse(competitorUrl);

  if (isScraperError(scraped)) {
    console.warn(`[competitor] Scrape failed for ${competitorUrl}: ${scraped.message}`);
    continue;
  }

  const snapshot: CompetitorSnapshot = {
    url: competitorUrl,
    title: trunc(sanitizeText(scraped.title), 2000),
    metaDescription: trunc(sanitizeText(scraped.metaDescription), 2000),
    h1: trunc(sanitizeText(scraped.h1), 2000),
    h2s: scraped.h2s.slice(0, 8).map((h) => trunc(sanitizeText(h), 500)),
  };

  competitors.push(snapshot);
}
```

**Sub-pattern 3 — SerpAPI call pattern** (lines 39–65, existing — to be reused, not duplicated):

```typescript
// Lines 40–45: SerpAPI fetch with timeout
const url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&api_key=${encodeURIComponent(key)}&num=10&gl=us&hl=en`;
const serpResponse = await fetch(url, {
  method: 'GET',
  headers: { 'Content-Type': 'application/json' },
  signal: AbortSignal.timeout(15_000),
});

// Lines 47–56: Error handling for SerpAPI status codes
if (!serpResponse.ok) {
  if (serpResponse.status === 401) {
    console.error(`[competitor] SerpAPI invalid API key`);
  } else if (serpResponse.status === 429) {
    console.error(`[competitor] SerpAPI rate limit reached`);
  } else {
    console.error(`[competitor] SerpAPI error: ${serpResponse.status}`);
  }
  return undefined;
}
```

Note: Change `gl=us&hl=en` to `gl=pl&hl=pl` for industry-aware queries. Keep `gl=us&hl=en` for the fallback path (English `inferredKeyword`).

**Sub-pattern 4 — Outer try/catch (lines 31–94)**

The entire function body is wrapped in a single `try { ... } catch (err) { return undefined; }`. All new logic lives inside this same wrapper — no new try/catch at function level.

**Sub-pattern 5 — `SanitizedPage` fields used for body metrics**

From `src/modules/scraper/types.ts` (lines 11–59), the fields available for body metric extraction:

| CompetitorSnapshot field | SanitizedPage source field | Notes |
|---|---|---|
| `wordCount` | `page.wordCount` | Direct — already computed in scraper |
| `hasFaq` | `page.h2s`, `page.h3s`, `page.bodyText` | Pattern match via `detectFaq()` helper |
| `schemaMarkupPresent` | `page.structuredDataTypes` | `page.structuredDataTypes.length > 0` |
| `imageAltCount` | `page.images.total`, `.missingAlt`, `.emptyAlt` | `Math.max(0, total - missingAlt - emptyAlt)` |
| `h2Count` | `page.h2s` | `page.h2s.length` (capped at 10) |
| `localKeywordDensity` | `page.bodyText`, location string | `occurrences / wordCount * 100` |

---

### `src/modules/vertical/playbooks/hospitality.ts` (config — `serpQueryTemplates` addition)

**Analog:** `src/modules/vertical/playbooks/real-estate.ts` (exact — same file structure)

**Existing file structure** (`src/modules/vertical/playbooks/hospitality.ts` lines 1–33, full file):
```typescript
import type { IndustryPlaybook } from '../types';

export const HospitalityPlaybook: IndustryPlaybook = {
  industry: 'hospitality',
  subtypes: [...],
  signals: { required: [...], optional: [...] },
  keywordPatterns: [...],          // ← for recommendation copy — DO NOT reuse for SERP
  localSeoRequired: true,
  contentSections: [...],
  faqTemplates: [...],
};
```

**CRITICAL distinction:** `keywordPatterns` in playbooks use tokens like `{city}`, `{starRating}` and are for recommendation copy generation, NOT for SERP queries. The SERP query templates are a separate concern defined in CONTEXT.md decisions.

**Extension target:** Add a separate exported constant alongside the playbook (not inside `IndustryPlaybook` type — that would require a type change across all playbooks):

```typescript
// Add below the HospitalityPlaybook export:
export const HOSPITALITY_SERP_TEMPLATES: string[] = [
  'apartament {location}',
  'nocleg {location}',
  'apartament z kominkiem {location}',
  'wynajem apartamentu {location}',
];
```

**Pattern rationale:** Keeping SERP templates as a standalone exported const (not inside `IndustryPlaybook`) means:
1. No changes needed to `IndustryPlaybook` type in `types.ts`
2. No changes to other playbooks that don't need SERP templates yet
3. The competitor module imports only what it needs: `import { HOSPITALITY_SERP_TEMPLATES } from '../vertical/playbooks/hospitality'`

Alternatively (and per RESEARCH.md recommendation), the templates can be defined inline in `competitor/index.ts` as a module-level constant — avoiding the need to modify any playbook files:

```typescript
// Inside competitor/index.ts (at module level, after imports):
const INDUSTRY_SERP_TEMPLATES: Partial<Record<Industry, string[]>> = {
  hospitality: [
    'apartament {location}',
    'nocleg {location}',
    'apartament z kominkiem {location}',
    'wynajem apartamentu {location}',
  ],
  real_estate: [
    'mieszkanie {location}',
    'dom {location}',
  ],
  local_service: [
    '{service_type} {location}',
  ],
  ecommerce: [
    '{product}',
    '{product} kupić',
  ],
};
```

CONTEXT.md decision says templates live "in its playbook (or fallback logic in competitor module)". RESEARCH.md recommends inline in competitor/index.ts to keep scope contained. The planner should pick inline in `competitor/index.ts` — it requires no playbook file changes and keeps all Phase 10 logic in one file.

---

### `src/modules/analysis/index.ts` (orchestrator — pass `industryResult` to competitor module)

**Analog:** `src/modules/analysis/index.ts` lines 125–147 — how `callClaudeForActionPlan` was added in Phase 9 using the same optional-spread pattern.

**Existing call site** (lines 92–104, full current code):
```typescript
// Step 3b: Fetch competitor data (non-fatal — uses resolved keyword from GSC or inferred)
let competitorData: CompetitorData | undefined;
try {
  const serpQuery =
    googleData?.gsc?.topQueries.find(q => q.opportunity === 'striking_distance')?.query
    ?? googleData?.gsc?.topQueries[0]?.query
    ?? analysis.inferredKeyword;

  if (serpQuery) {
    competitorData = await fetchCompetitorData(serpQuery, userId);
  }
} catch (err) {
  console.error('[analysis] Competitor data fetch failed:', err instanceof Error ? err.message : err);
}
```

**Extension pattern** — copy the Phase 9 pattern for passing `industryResult` optionally (lines 126–147 show how to spread optional args):
```typescript
// AFTER Phase 10 — only the inner call changes:
if (serpQuery) {
  competitorData = await fetchCompetitorData(serpQuery, userId, industryResult);
}
```

`industryResult` is already in scope at this point (assigned at lines 84–89, before step 3b). No other orchestrator changes needed.

**Persistence pattern** (lines 151–167) — unchanged. `competitorData` is already spread into `resultPayload` via the conditional spread pattern:
```typescript
...(competitorData ? { competitorData } : {}),
```

The extended `CompetitorSnapshot` fields are automatically included because `competitorData` is typed as `CompetitorData` which contains `CompetitorSnapshot[]`.

---

### `tests/unit/competitor.test.ts` (new test file)

**Analog:** `tests/unit/vertical-detect.test.ts` (pure unit tests for a module-level function; no HTTP mocks needed for deterministic helpers)

**Test file structure pattern** (`tests/unit/vertical-detect.test.ts` lines 1–53):
```typescript
import { describe, it, expect, vi } from 'vitest';
import { detectIndustry } from '@/modules/vertical/detect';
import type { SanitizedPage } from '@/modules/scraper/types';

// Mock external I/O at top of file
vi.mock('@anthropic-ai/sdk', () => { ... });

// Fixture factory — builds minimal valid input
function makePage(overrides: Partial<SanitizedPage> = {}): SanitizedPage {
  return { /* full SanitizedPage with all required fields */ ...overrides };
}

describe('descriptive block name', () => {
  it('specific behavior under test', async () => {
    const result = await detectIndustry(makePage({ ... }));
    expect(result.industry).toBe('real_estate');
  });
});
```

**For competitor tests**, no external mock needed for `buildSerpQueries`, `scoreCompetitorRelevance`, `detectFaq`, `computeLocalKeywordDensity` — all are pure functions. Mock `fetchAndParse` for `scrapeBodyMetrics` tests:

```typescript
// At top of tests/unit/competitor.test.ts:
import { describe, it, expect, vi } from 'vitest';

vi.mock('@/modules/scraper/index', () => ({
  fetchAndParse: vi.fn(),
  isScraperError: (r: unknown) => typeof r === 'object' && r !== null && (r as { type?: string }).type === 'error',
}));

import { fetchAndParse } from '@/modules/scraper/index';
```

**Also see** `tests/unit/action-plan.test.ts` lines 1–25 for the pattern of mocking Anthropic SDK and using a fixture factory (`makeProposal`).

---

## Shared Patterns

### Non-fatal error handling
**Source:** `src/modules/competitor/index.ts` lines 72–75
**Apply to:** All three new helpers inside competitor/index.ts
```typescript
if (isScraperError(scraped)) {
  console.warn(`[competitor] Scrape failed for ${competitorUrl}: ${scraped.message}`);
  continue;
}
```
For relevance scoring: wrap `scoreCompetitorRelevance` in try/catch, return `50` on error.
For body metric extraction: wrap `scrapeBodyMetrics` in try/catch, return `undefined` per field on error.

### Log prefix convention
**Source:** `src/modules/competitor/index.ts` lines 49, 50, 52, 73, 92; `src/modules/analysis/index.ts` lines 88, 103, 117, 146
**Apply to:** All new `console.error` / `console.warn` calls
```typescript
// Pattern: [module-name] descriptive message
console.warn(`[competitor] Scrape failed for ${competitorUrl}: ${scraped.message}`);
console.error('[competitor] Unexpected error:', err instanceof Error ? err.message : err);
```

### Sanitize before storing
**Source:** `src/modules/competitor/index.ts` lines 80–83
**Apply to:** All text fields on the extended `CompetitorSnapshot`
```typescript
title: trunc(sanitizeText(scraped.title), 2000),
metaDescription: trunc(sanitizeText(scraped.metaDescription), 2000),
h1: trunc(sanitizeText(scraped.h1), 2000),
h2s: scraped.h2s.slice(0, 8).map((h) => trunc(sanitizeText(h), 500)),
```
Body metrics (wordCount, hasFaq, etc.) are computed numeric/boolean values derived from already-sanitized `SanitizedPage` fields — they do NOT need additional sanitization.

### Optional parameter spread in orchestrator
**Source:** `src/modules/analysis/index.ts` lines 138–140
**Apply to:** Passing `industryResult` to `fetchCompetitorData`
```typescript
...(industryResult ? { industryResult } : {}),
...(competitorData ? { competitorData } : {}),
```

---

## No Analog Found

No files in Phase 10 are entirely novel — all are extensions of existing files or follow exact patterns already present.

| File | Reason |
|---|---|
| `scoreCompetitorRelevance` helper | The deterministic scoring logic (OTA domain lists, keyword matching) has no direct analog in the codebase, but its structure (pure function returning number) is trivial. Use RESEARCH.md Section "Pattern 2: Competitor Relevance Scoring" directly. |
| `buildSerpQueries` helper | No existing analog for query template interpolation. Use RESEARCH.md Section "Pattern 1: Industry-Aware Query Selection" directly. |

---

## Key Pitfalls Captured from RESEARCH.md

1. **DO NOT** use `playbook.keywordPatterns` for SERP queries — those tokens (`{city}`, `{property_type}`) are for recommendation copy, not SerpAPI calls.
2. `page.h2s.length` is capped at `MAX_H2S = 10` (scraper/index.ts line 11) — document `h2Count` as "capped at 10".
3. `imageAltCount = Math.max(0, total - missingAlt - emptyAlt)` — guard against negative.
4. City string from `IndustryResult.location.city` must be `.toLowerCase()` before template interpolation.
5. `ecommerce` industry has no city extraction — skip `{location}` templates, use only `{product}`/`{product} kupić`.
6. SSRF guard: validate competitor URL hostname is not `localhost`, `127.0.0.1`, or private IP before calling `fetchAndParse`.
7. SerpAPI `gl=pl&hl=pl` for industry-aware Polish queries (Open Question — default to pl/pl).

---

## Metadata

**Analog search scope:** `src/modules/competitor/`, `src/modules/analysis/`, `src/modules/vertical/`, `src/modules/scraper/`, `src/modules/action-plan/`, `tests/unit/`
**Files read:** 16
**Pattern extraction date:** 2026-06-01
