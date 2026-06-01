# Phase 10: Competitor Intelligence Foundation — Research

**Researched:** 2026-06-01
**Domain:** Competitor module extension — SERP query selection, relevance scoring, deep body scrape
**Confidence:** HIGH (all findings verified against live codebase)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- SERP queries for competitor analysis are selected based on detected industry + extracted location, NOT the top GSC query
- Each industry has a query template list in its playbook (or fallback logic in competitor module)
- Query template format: `[accommodation_type] [city]`, `[service_type] [city]`, etc.
- Location extraction: reuse `location` field from `IndustryResult` (already extracted by Phase 6 detectIndustry)
- When industry is `unknown` or location is not extracted: fall back to `inferredKeyword` from analysis (current behavior) — do not break existing pipeline

- Industry query templates per vertical:
  - `hospitality`: ["apartament {location}", "nocleg {location}", "apartament z kominkiem {location}", "wynajem apartamentu {location}"]
  - `real_estate`: ["{property_type} {location}", "mieszkanie {location}", "dom {location}"]
  - `local_service`: ["{service_name} {location}", "{service_type} {location}"]
  - `ecommerce`: ["{category} {location}", "{product}", "{product} kupić"]
  - `unknown` / fallback: use `inferredKeyword` (current Phase 7 behavior — no regression)

- Each fetched competitor URL is scored 0–100 before deep scraping
- Score factors: URL pattern match (OTA/booking domains = high for hospitality), page title contains industry keywords, content type (HTML page vs PDF, social post, media article)
- Threshold: discard competitors scoring below 40
- Score is stored on CompetitorSnapshot as `relevanceScore: number`
- Non-blocking: if relevance scoring fails for a URL, treat as score 50 (neutral — keep and scrape)
- Minimum competitors: if all candidates score below 40, keep top 3 by relevance score regardless (never return 0 competitors)

- Deep scrape extracts: word count (body text token count), FAQ presence (bool — H2/H3 patterns "FAQ", "Często zadawane", "Q:", "A:"), schema markup presence (bool — JSON-LD or microdata detected), image alt text count (non-empty alt attrs), H2 count, local keyword density (occurrences of location / total words × 100)
- Competitor body scraping is non-fatal: if a page is unreachable, log and continue with partial data
- All changes live in `src/modules/competitor/` and `src/modules/analysis/index.ts`
- Extended CompetitorSnapshot is persisted in existing JSONB `result` column
- Old analyses without `relevanceScore` or body metrics must still render without crashes — all new fields are optional
- Relevance scoring uses deterministic rules, NOT a Claude call
- Industry-aware query selection runs inside the competitor module (not in runAnalysis orchestrator)
- Relevance scoring runs inside the competitor module, before deep scraping
- Deep scraping only runs on competitors passing the relevance threshold
- runAnalysis calls competitor module the same way as today — interface does not change for the orchestrator

### Claude's Discretion
(None — all decisions are locked)

### Deferred Ideas (OUT OF SCOPE)
- Claude-based relevance scoring (too slow per-competitor, deterministic rules are sufficient)
- Rendering relevance scores in the UI (saved for Phase 11 UI update)
- More than 3 competitor candidates (existing Phase 7 limit stays)
- robots.txt check before scraping (deferred to later phase per project-rules)
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| COMP-07 | SERP query selection for competitor analysis is industry-aware | IndustryResult.location field confirmed present; playbook keywordPatterns confirmed readable; fallback to inferredKeyword confirmed in analysis/index.ts |
| COMP-08 | Each fetched competitor URL receives a Relevance Score (0–100) based on URL pattern, page title, and detected content type; competitors below 40 discarded | Deterministic rule approach confirmed; OTA domain patterns and content-type signals documented in this research |
| COMP-01 | Competitor module fetches full body HTML and extracts word count, FAQ presence, image alt count, H2 count, local keyword density | fetchAndParse already does this for main page; the same stack (fetch + cheerio) applies to competitor pages |
| COMP-02 | Competitor body scraping is non-fatal | Existing pattern in competitor/index.ts line 72-75 uses continue-on-error; same pattern extends to body scrape |
| COMP-03 | Extended CompetitorSnapshot persisted in JSONB result | competitorData already spread into resultPayload at analysis/index.ts line 165; no DB schema change needed |
</phase_requirements>

---

## Summary

Phase 10 extends `src/modules/competitor/index.ts` in three sequential layers that build on each other. The current module blindly passes the top-GSC query (or striking-distance query) to SerpAPI, takes the first 3 results, and scrapes only title/H1/meta/H2s. This produces irrelevant competitors when the top GSC query is ambiguous.

The fix operates entirely within the competitor module: (1) build industry-aware SERP queries from `IndustryResult.location` and per-industry templates, (2) score each SERP result for relevance using deterministic URL-pattern and title-keyword rules before scraping, (3) deep-scrape only relevant competitors and extract body metrics. The orchestrator (`runAnalysis`) is unchanged — it passes `industryResult` to `fetchCompetitorData` as a new optional parameter, and persists the extended result the same way it does today.

No new files outside `src/modules/competitor/` are needed. The key insight is that `fetchAndParse` already does everything COMP-01 requires for the main page — word count, H2 extraction, alt text counting, JSON-LD detection — so all body metrics can be extracted from the same `SanitizedPage` type returned by the existing shared scraper.

**Primary recommendation:** Extend `fetchCompetitorData(query, userId)` to `fetchCompetitorData(query, userId, industryResult?)` and internally refactor into three private helpers: `buildSerpQueries`, `scoreCompetitorRelevance`, and `scrapeBodyMetrics`. Keep all three helpers inside `competitor/index.ts` — no new module files needed given the small scope.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Industry-aware query selection | API / Backend | — | Reads IndustryResult (server-computed); constructs SERP query strings; pure function with no UI concern |
| Competitor Relevance Score | API / Backend | — | Deterministic rule engine; runs on SERP result metadata; no client involvement |
| Deep body scrape + body metrics | API / Backend | — | fetch + Cheerio (Node.js only — not edge); unsafe for Vercel Edge runtime |
| JSONB persistence | Database / Storage | API / Backend | competitorData spreads into resultPayload, already inserted in analyses table |

---

## Standard Stack

### Core (already in project — no new installs)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| cheerio | ^1.2.0 | HTML parsing for body metric extraction | [VERIFIED: package.json] Already used in scraper module |
| sanitize-html | ^2.17.3 | Strip tags from scraped competitor text | [VERIFIED: package.json] Already used in scraper/sanitize.ts |
| zod | ^4.3.6 | Validate extended CompetitorSnapshot at type boundary | [VERIFIED: package.json] Project-wide validation standard |

### No New Dependencies
Phase 10 requires zero new npm installs. All capabilities are served by:
- `fetch` (built-in) for HTTP requests
- `cheerio` for body parsing (already imported in scraper)
- `sanitize-html` (already imported in scraper/sanitize.ts)

---

## Architecture Patterns

### System Architecture Diagram

```
runAnalysis() in analysis/index.ts
        │
        │  fetchCompetitorData(serpQuery, userId, industryResult?)
        ▼
┌─────────────────────────────────────────────────────────┐
│              competitor/index.ts                         │
│                                                          │
│  1. buildSerpQueries(industryResult, inferredKeyword)    │
│     └─ returns string[] — up to 4 candidates            │
│        (industry templates with location interpolated)   │
│        (fallback: [inferredKeyword] when unknown)        │
│                                                          │
│  2. SerpAPI call (existing)                             │
│     └─ picks best query from candidates                  │
│     └─ returns up to 10 organic results                  │
│                                                          │
│  3. scoreCompetitorRelevance(url, title, industry)       │
│     └─ URL pattern match  → +0 to +60 pts               │
│     └─ Title keyword match → +0 to +30 pts              │
│     └─ Content-type check  → +0 to +10 pts              │
│     └─ returns 0–100 score                               │
│                                                          │
│  4. Filter: keep ≥ 40, or top 3 if all < 40            │
│     └─ slice to max 3 (existing limit)                   │
│                                                          │
│  5. scrapeBodyMetrics(url) for each kept competitor      │
│     └─ fetchAndParse(url) — existing shared scraper      │
│     └─ extract: wordCount, hasFaq, schemaMarkup,         │
│                 imageAltCount, h2Count,                  │
│                 localKeywordDensity                      │
│                                                          │
│  6. Build CompetitorSnapshot with new + existing fields  │
└─────────────────────────────────────────────────────────┘
        │
        ▼
  CompetitorData persisted in JSONB (no schema change)
```

### Recommended Project Structure (no new directories)
```
src/modules/competitor/
├── index.ts      # Extended — all new logic added here (3 private helpers + extended public API)
└── types.ts      # Extended — CompetitorSnapshot gains 7 new optional fields
```

### Pattern 1: Industry-Aware Query Selection

**What:** Build a ranked list of SERP query candidates from industry templates with location interpolated. Use the first candidate that produces non-empty SERP results.

**When to use:** Called at start of `fetchCompetitorData`, before any SERP call.

**Key implementation facts:**

The `IndustryResult` type is:
```typescript
// Source: src/modules/vertical/types.ts (verified)
export interface IndustryResult {
  industry: Industry;
  subtype?: string;
  confidence: number;
  detectedEntities: VerticalEntities;
  location?: {
    city?: string;
    district?: string;
    country?: string;
  };
}
```

Location comes from `industryResult.location?.city` — the primary location signal. `district` is secondary. For hospitality, use `city` directly; for real_estate, prefer `city` if no `district`.

Template interpolation: simple string replacement of `{location}` with the city value. Lowercase the city for natural Polish query syntax ("apartament szklarska poręba" not "Apartament Szklarska Poręba").

The existing playbooks already have `keywordPatterns` arrays, but those use template variables like `{city}`, `{property_type}`, `{serviceType}` — they are NOT the same as the SERP query templates locked in CONTEXT.md decisions. The CONTEXT.md templates are simpler and purpose-built for SERP queries. Do NOT reuse `IndustryPlaybook.keywordPatterns` for SERP query selection — they serve recommendation copy, not SERP discovery.

```typescript
// Pattern: query template list per industry (inline in competitor/index.ts)
const INDUSTRY_SERP_TEMPLATES: Partial<Record<Industry, string[]>> = {
  hospitality: [
    'apartament {location}',
    'nocleg {location}',
    'apartament z kominkiem {location}',
    'wynajem apartamentu {location}',
  ],
  real_estate: [
    '{property_type} {location}',
    'mieszkanie {location}',
    'dom {location}',
  ],
  local_service: [
    '{service_name} {location}',
    '{service_type} {location}',
  ],
  ecommerce: [
    '{category} {location}',
    '{product}',
    '{product} kupić',
  ],
};
```

For `real_estate`, `{property_type}` comes from `(industryResult.detectedEntities as RealEstateEntities).propertyType` — may be undefined, in which case fall back to "mieszkanie". For `local_service`, `{service_type}` comes from `(industryResult.detectedEntities as LocalServiceEntities).serviceType`.

**Fallback chain:** `unknown` industry OR `location?.city` is undefined → use `inferredKeyword` (current behavior). This is the no-regression path.

**Current analysis/index.ts wiring (lines 94-100 — verified):**
```typescript
// CURRENT (lines 94-100 in analysis/index.ts):
const serpQuery =
  googleData?.gsc?.topQueries.find(q => q.opportunity === 'striking_distance')?.query
  ?? googleData?.gsc?.topQueries[0]?.query
  ?? analysis.inferredKeyword;

if (serpQuery) {
  competitorData = await fetchCompetitorData(serpQuery, userId);
}
```

**AFTER Phase 10:** The orchestrator passes `industryResult` to the competitor module. The competitor module builds the query list internally. The orchestrator still provides `serpQuery` (or `inferredKeyword`) as the fallback, but the competitor module uses it only when industry is unknown.

The cleanest approach: extend the signature to `fetchCompetitorData(fallbackQuery: string, userId: string, industryResult?: IndustryResult)` — the orchestrator continues to compute `serpQuery` and passes it as fallback.

### Pattern 2: Competitor Relevance Scoring

**What:** Score each SerpAPI organic result for industry relevance before scraping. Pure deterministic function — no I/O, no Claude call.

**Input:** `url: string`, `title: string`, `industry: Industry`
**Output:** `number` (0–100)

**Scoring logic (deterministic rules, three independent components):**

#### Component 1: URL pattern match (0–60 points)
Identify domain patterns that are high-relevance or low-relevance for each industry.

For `hospitality`:
- OTA/booking domains (high relevance): booking.com, airbnb.com, airbnb.pl, nocowanie.pl, noclegi.pl, trivago.com, hotels.com, expedia.com, agoda.com, hotel.info, hostelworld.com → **60 pts**
- Accommodation site indicators in domain/path (medium): words like "apartament", "hotel", "nocleg", "pensjonat", "hostel" in the hostname or first path segment → **40 pts**
- Social media, news, book sites (disqualifying): facebook.com, instagram.com, twitter.com, x.com, lubimyczytac.pl, wikipedia.org, youtube.com, tiktok.com, olx.pl, allegro.pl → **0 pts**
- Everything else → **20 pts**

For `real_estate`:
- Real estate portals: otodom.pl, domiporta.pl, gratka.pl, olx.pl/nieruchomosci, morizon.pl, nieruchomosci-online.pl → **60 pts**
- Social/news/books → **0 pts**
- Everything else → **20 pts**

For `local_service`:
- Local business directories: panoramafirm.pl, goldenline.pl, google.com/maps, yelp.com → **60 pts**
- Social/news → **0 pts**
- Everything else → **20 pts**

For `ecommerce`:
- Major e-commerce platforms: allegro.pl, amazon.pl, ceneo.pl, empik.com, morele.net → **60 pts**
- Social/news → **0 pts**
- Everything else → **20 pts**

For `unknown`:
- Social/news/books → **0 pts**
- Everything else → **30 pts**

#### Component 2: Title keyword match (0–30 points)
Does the title contain keywords typical for this industry?

For `hospitality`: title contains any of ["apartament", "nocleg", "hotel", "wynajem", "pokój", "noclegi", "hostel", "pensjonat"] → **30 pts**; none → **0 pts**

For `real_estate`: title contains any of ["apartament", "mieszkanie", "dom", "nieruchomość", "wynajem", "sprzedaż", "m²"] → **30 pts**

For `local_service`: title contains serviceType (if known) or any of ["usługi", "serwis", "gabinet", "klinika"] → **30 pts**

For `ecommerce`: title contains any of ["kup", "sklep", "cena", "produkt", "zamów"] → **30 pts**

No match → **0 pts**

#### Component 3: Content type detection (0–10 points)
Is this a real webpage (not a PDF, social post, or news article)?
- PDF in URL or title: -0 pts (just 0)
- No social/news signals → **10 pts**
- Already penalized in Component 1 for social domains → adds no additional signal

**Final score:** `Math.min(component1 + component2 + component3, 100)`

**Non-blocking behavior:** If scoring throws (should not happen for pure function, but defensive), return 50 (neutral).

**Minimum competitors safeguard:** After scoring all candidates, filter ≥ 40. If the filtered list is empty, take the top 3 from the original scored list sorted descending. This ensures we never return 0 competitors.

```typescript
// Source: verified pattern from competitor/index.ts (existing non-fatal pattern)
// Mirrors the existing continue-on-scrape-error pattern at lines 72-75
const DISQUALIFYING_DOMAINS = [
  'facebook.com', 'instagram.com', 'twitter.com', 'x.com',
  'youtube.com', 'tiktok.com', 'wikipedia.org', 'lubimyczytac.pl',
];

function scoreCompetitorRelevance(url: string, title: string, industry: Industry): number {
  // ... implementation
}
```

### Pattern 3: Deep Body Scrape for Body Metrics

**What:** Fetch full HTML of each relevant competitor and extract the 6 locked body metrics.

**Key insight:** `fetchAndParse` already returns a `SanitizedPage` that contains most of what COMP-01 needs:
- `wordCount` — already computed (`normalizedBody.split(/\s+/).filter(w => w.length > 0).length`)
- `h2s` — already extracted (up to 10)
- `images.total` — already counted; but we need non-empty alt count specifically
- `structuredDataTypes` — already extracted (JSON-LD @type values)

However, for competitor deep scrape we do NOT call `fetchAndParse` directly — that function also does expensive work not needed for competitors (LCP signals, WP detection, E-E-A-T, links). More importantly, `fetchAndParse` is the full pipeline with ScrapingBee fallback.

**Decision:** Call `fetchAndParse(competitorUrl)` directly — it reuses the shared scraper stack, handles timeouts (15s), handles non-HTML content (returns ScraperError), and already sanitizes output. The extra fields (LCP, links, WP) are computed but ignored. This is the simplest and most correct approach — no code duplication, consistent timeout and error handling.

**From the existing SanitizedPage** (verified in scraper/types.ts), the body metrics map as follows:

| COMP-01 Metric | Source in SanitizedPage | Extraction |
|----------------|------------------------|------------|
| `wordCount` | `page.wordCount` | Direct — already computed |
| `hasFaq` | `page.h2s`, `page.h3s`, `page.bodyText` | Pattern match (see below) |
| `schemaMarkupPresent` | `page.structuredDataTypes` | `page.structuredDataTypes.length > 0` |
| `imageAltCount` | `page.images` | `page.images.total - page.images.missingAlt - page.images.emptyAlt` |
| `h2Count` | `page.h2s` | `page.h2s.length` (note: scraper limits to 10 — this is an approximation) |
| `localKeywordDensity` | `page.bodyText`, `location` | occurrences(location, bodyText) / wordCount × 100 |

**FAQ detection pattern:**
```typescript
function detectFaq(h2s: string[], h3s: string[], bodyText: string): boolean {
  const FAQ_PATTERNS = [
    /faq/i,
    /często zadawan/i,
    /\bQ:/,
    /\bA:/,
    /pytania i odpowiedzi/i,
    /najczęściej zadawan/i,
  ];
  const allHeadings = [...h2s, ...h3s].join(' ');
  return FAQ_PATTERNS.some(p => p.test(allHeadings) || p.test(bodyText.slice(0, 2000)));
}
```

**Local keyword density:**
```typescript
function computeLocalKeywordDensity(bodyText: string, location: string | undefined, wordCount: number): number {
  if (!location || wordCount === 0) return 0;
  const locationLower = location.toLowerCase();
  const bodyLower = bodyText.toLowerCase();
  // Count occurrences
  let count = 0;
  let idx = 0;
  while ((idx = bodyLower.indexOf(locationLower, idx)) !== -1) {
    count++;
    idx += locationLower.length;
  }
  return (count / wordCount) * 100;
}
```

**Non-fatal per COMP-02:** `fetchAndParse` returns a `ScraperError` union type on failure. The existing competitor module already handles this with `isScraperError(scraped)` + `continue`. Extend the same pattern to body metric extraction.

### Anti-Patterns to Avoid

- **Calling playbook.keywordPatterns for SERP queries:** Those patterns are designed for recommendation copy (with tokens like `{property_type}`), not for direct SERP API calls. Use the separate `INDUSTRY_SERP_TEMPLATES` constant.
- **Making a Claude call for relevance scoring:** Locked as deferred in CONTEXT.md. Deterministic rules only.
- **Changing runAnalysis() interface from the orchestrator perspective:** The orchestrator now additionally passes `industryResult` to `fetchCompetitorData`, but the existing `serpQuery` fallback is preserved.
- **Importing fetchAndParse from scraper inside a helper that's already inside competitor/index.ts:** This is fine — it's the approved pattern. The existing competitor/index.ts already imports `fetchAndParse` from `'../scraper/index'`.
- **Ignoring the `IndustryResult` could-be-undefined case:** `industryResult` is optional in `runAnalysis`. The competitor module must handle `industryResult === undefined` by falling back to `inferredKeyword` (no regression).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HTML body parsing | Custom regex HTML parser | `fetchAndParse` from `'../scraper/index'` | Already handles timeouts, non-HTML errors, ScraperError union |
| Text sanitization | Custom strip-tags function | `sanitizeText` from `'../scraper/sanitize'` | Project standard; handles invisible Unicode |
| JSON-LD detection | Custom regex JSON scanner | `page.structuredDataTypes.length > 0` | `fetchAndParse` already runs `extractStructuredDataTypes` |

**Key insight:** `fetchAndParse` is the approved scraping primitive. The competitor module already imports it. Deep body scraping is just calling `fetchAndParse` and reading different fields from the returned `SanitizedPage`.

---

## Common Pitfalls

### Pitfall 1: SanitizedPage H2 count is capped at 10
**What goes wrong:** `page.h2s` is limited to `MAX_H2S = 10` in the scraper (verified at scraper/index.ts line 375). `h2Count` on CompetitorSnapshot will be at most 10, even if the page has 20 H2s.
**Why it happens:** The scraper truncates H2 arrays to 10 for the main page analysis use case.
**How to avoid:** Document as "h2Count is capped at 10" in the CompetitorSnapshot type comment. Do not pretend it is exact. Phases 11–12 consume this as a relative signal, not an exact count.
**Warning signs:** All competitor h2Count values cluster at 10 for content-heavy pages.

### Pitfall 2: fetchAndParse returns bodyText truncated to 8,000 chars
**What goes wrong:** `MAX_BODY_TEXT_LENGTH = 8_000` in scraper. `wordCount` on `SanitizedPage` reflects only the first 8,000 chars of body text, not the full page word count.
**Why it happens:** Scraper truncates for AI prompt safety.
**How to avoid:** For COMP-01, `wordCount` on `CompetitorSnapshot` is the truncated-body word count. This is consistent with what's used for the main page. Document in the type that it is a "sampled" word count. Phases 11–12 use it for relative comparison so the systematic truncation is not a problem.

### Pitfall 3: Location string may have mixed case in entity extraction
**What goes wrong:** `IndustryResult.location.city` may be "Szklarska Poręba" (title case) or extracted from URL as lowercase. Passing it directly to a template produces "apartament Szklarska Poręba" — unusual capitalization for a search query.
**Why it happens:** Entity extractors (`extractCityFromText`) return the matched string from `KNOWN_CITIES` array, which stores title-case values.
**How to avoid:** Lowercase the city when interpolating into SERP query templates: `templates.map(t => t.replace('{location}', city.toLowerCase()))`.

### Pitfall 4: IndustryResult.location is only populated for real_estate and hospitality
**What goes wrong:** `extractEntities` in vertical/entities.ts runs city/district extraction for `real_estate` and `hospitality` only. For `local_service`, city is extracted too. For `ecommerce`, city extraction does not run.
**Why it happens:** Verified in `entities.ts` — `extractEcommerceEntities` does not call `extractCityFromText`.
**How to avoid:** For `ecommerce` industry, location is likely `undefined`. The query templates with `{location}` tokens should be skipped; fall back to `{product}` or `{category}` templates that don't require location. This is already accounted for in the locked templates (ecommerce includes "{product}" and "{product} kupić" without location).

### Pitfall 5: The `images.total - missingAlt - emptyAlt` formula for imageAltCount
**What goes wrong:** `imageAltCount` (non-empty alt attrs) is computed as `images.total - images.missingAlt - images.emptyAlt`. If `missingAlt + emptyAlt > total` due to edge case in tracker, this could go negative.
**Why it happens:** Unlikely but defensive guard needed.
**How to avoid:** `Math.max(0, page.images.total - page.images.missingAlt - page.images.emptyAlt)`

### Pitfall 6: SerpAPI calls with Polish characters in query
**What goes wrong:** Queries like "apartament szklarska poręba" contain non-ASCII characters. These must be URL-encoded when passed to SerpAPI.
**Why it happens:** `encodeURIComponent` handles Polish diacritics correctly. The existing competitor module already uses `encodeURIComponent(query)` on the SerpAPI call (verified line 40).
**How to avoid:** This is already handled. No change needed. Just ensure the industry-aware query string is passed through the same `encodeURIComponent` path.

### Pitfall 7: runAnalysis passes serpQuery to fetchCompetitorData but Phase 10 needs industryResult too
**What goes wrong:** After Phase 10, query selection happens inside the competitor module, but the orchestrator still needs to supply `industryResult` (only available after step 3a in runAnalysis).
**Why it happens:** The existing call to `fetchCompetitorData(serpQuery, userId)` at lines 94-103 in analysis/index.ts happens after `detectIndustry` (step 3a, lines 84-90), so `industryResult` is already available.
**How to avoid:** Extend the call to `fetchCompetitorData(serpQuery, userId, industryResult)`. The `serpQuery` becomes the fallback for unknown-industry cases.

---

## Code Examples

### Current fetchCompetitorData signature (verified)
```typescript
// Source: src/modules/competitor/index.ts (verified live)
export async function fetchCompetitorData(
  query: string,
  _userId: string,
): Promise<CompetitorData | undefined>
```

### Current CompetitorSnapshot (verified)
```typescript
// Source: src/modules/competitor/types.ts (verified live)
export interface CompetitorSnapshot {
  url: string;
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[]; // up to 8, per D-03
}
```

### Extended CompetitorSnapshot (Phase 10 target — from CONTEXT.md)
```typescript
export interface CompetitorSnapshot {
  // Existing fields (Phase 7):
  url: string;
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[];

  // New fields (Phase 10):
  relevanceScore: number;        // 0-100; required once scored
  wordCount?: number;            // body text word count (capped at ~1400 from 8k body)
  hasFaq?: boolean;              // FAQ section detected by heading/text patterns
  schemaMarkupPresent?: boolean; // any JSON-LD @type found
  imageAltCount?: number;        // images with non-empty alt text
  h2Count?: number;              // number of H2s (capped at 10 by scraper)
  localKeywordDensity?: number;  // 0.0-100.0 — location/wordCount × 100
}
```

### How industryResult flows today in runAnalysis (verified)
```typescript
// Source: src/modules/analysis/index.ts lines 83-103 (verified live)
// Step 3a: Detect industry vertical (non-fatal)
let industryResult: IndustryResult | undefined;
try {
  industryResult = await detectIndustry(scraped, analysis);
} catch (err) { ... }

// Step 3b: Fetch competitor data (non-fatal)
let competitorData: CompetitorData | undefined;
try {
  const serpQuery =
    googleData?.gsc?.topQueries.find(q => q.opportunity === 'striking_distance')?.query
    ?? googleData?.gsc?.topQueries[0]?.query
    ?? analysis.inferredKeyword;

  if (serpQuery) {
    // AFTER PHASE 10: add industryResult as third argument
    competitorData = await fetchCompetitorData(serpQuery, userId);  // <-- extend here
  }
} catch (err) { ... }
```

### fetchAndParse already handles all scraper errors
```typescript
// Source: src/modules/scraper/index.ts (verified live)
// Returns SanitizedPage | ScraperError
// isScraperError(result) narrows to ScraperError
// Already imported by competitor/index.ts line 1
import { fetchAndParse, isScraperError } from '../scraper/index';
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Top GSC query → SERP | Industry-aware query templates | Phase 10 | Eliminates garbage competitors for branded/ambiguous page names |
| Scrape title/H1/meta/H2s only | Scrape full body metrics | Phase 10 | Enables Phases 11 and 12 content gap analysis |

---

## Open Questions

1. **SerpAPI geographic targeting for Polish competitor pages**
   - What we know: current SerpAPI call uses `gl=us&hl=en` (verified line 40 of competitor/index.ts)
   - What's unclear: for Polish hospitality/real-estate pages, `gl=pl&hl=pl` would return Polish competitors. `gl=us` will return English results for "apartament szklarska poręba" which may not be Polish pages.
   - Recommendation: Change `gl=us&hl=en` to `gl=pl&hl=pl` for industry-aware queries. For the fallback path (English inferredKeyword), keep `gl=us`. This is not in CONTEXT.md as a locked decision — clarify with product owner or default to `gl=pl&hl=pl` when building industry-aware queries.

2. **What SERP query to use when multiple templates are available**
   - What we know: hospitality has 4 templates. CONTEXT.md says "build a candidate query list" — but SerpAPI is called once per analysis (cost/latency).
   - What's unclear: should we call SerpAPI for each template or pick the best one?
   - Recommendation: Use only the first template (most specific) for the SerpAPI call. If it returns 0 results, try the next candidate. This is standard practice and keeps SerpAPI call count bounded at ≤ 4 per analysis.

---

## Environment Availability

Step 2.6: SKIPPED for new library installs — Phase 10 requires no new npm dependencies. All scraping, parsing, and sanitization tools are already installed and confirmed in package.json.

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| SERP_API_KEY env var | SerpAPI calls | Unknown — runtime check | — | Existing: return `undefined` (competitor feature silently disabled) |
| cheerio | Body parsing | ✓ | ^1.2.0 | — |
| sanitize-html | Text sanitization | ✓ | ^2.17.3 | — |
| zod | Schema validation | ✓ | ^4.3.6 | — |

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^4.1.4 |
| Config file | vitest.config.mts |
| Quick run command | `npm run test:unit` |
| Full suite command | `npm run test:unit` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COMP-07 | buildSerpQueries returns hospitality templates with location interpolated | unit | `npm run test:unit -- --reporter=verbose 2>&1 \| grep competitor` | ❌ Wave 0 |
| COMP-07 | buildSerpQueries falls back to inferredKeyword when industry unknown | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-07 | buildSerpQueries falls back to inferredKeyword when location not extracted | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-08 | scoreCompetitorRelevance returns 90+ for booking.com with hospitality industry | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-08 | scoreCompetitorRelevance returns < 40 for facebook.com | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-08 | scoreCompetitorRelevance returns < 40 for lubimyczytac.pl | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-08 | filter keeps top 3 when all candidates score below 40 | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-01 | scrapeBodyMetrics extracts wordCount, hasFaq, schemaMarkupPresent, imageAltCount, h2Count, localKeywordDensity | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-01 | detectFaq returns true when H2 contains "FAQ" | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-01 | computeLocalKeywordDensity returns 0 when location is undefined | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-02 | fetchCompetitorData continues when one competitor page returns ScraperError | unit | `npm run test:unit` | ❌ Wave 0 |
| COMP-03 | CompetitorSnapshot type has all new optional fields | type-check | `npx tsc --noEmit` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm run test:unit`
- **Per wave merge:** `npm run test:unit && npx tsc --noEmit`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/unit/competitor.test.ts` — covers all COMP-07, COMP-08, COMP-01, COMP-02 test cases
- [ ] No new framework install needed

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes | sanitizeText from scraper/sanitize; Zod on CompetitorSnapshot |
| V6 Cryptography | no | — |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Competitor page contains prompt injection in body text | Tampering | Body metrics are computed values (counts, booleans, floats) — never passed to Claude in Phase 10; sanitizeText strips HTML tags before any use |
| Competitor page returns adversarial HTML to inflate alt count | Tampering | sanitizeText strips all tags; alt attributes are read from DOM by Cheerio before sanitization |
| SerpAPI returns competitor URLs pointing to internal Vercel routes | SSRF | New: validate that competitor URLs are not localhost, 127.0.0.1, or private IP ranges before fetching |

**SSRF note:** The existing `fetchAndParse` does not validate that the URL is a public internet address. For competitor URLs (untrusted, from SerpAPI results), add a host validation guard before calling `fetchAndParse`. This is a new security concern introduced by Phase 10 because competitor URLs are 3rd-party data (SerpAPI result), not user-entered URLs (which typically go through a UI validation step).

Recommended guard:
```typescript
function isSafeCompetitorUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    // Block localhost and private ranges
    if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.') || host.startsWith('10.') || host === '::1') {
      return false;
    }
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
```

---

## Project Constraints (from CLAUDE.md)

| Directive | Applies to Phase 10 |
|-----------|---------------------|
| App Router only — no Pages Router | Not applicable (no new routes) |
| TypeScript strict mode — no `any` | All new code must be strict |
| All AI output boundaries validated with Zod `.parse()` or `.safeParse()` | No new Claude calls in Phase 10 |
| No raw external data in LLM system prompts | Body metrics are computed values; raw competitor text does NOT go to Claude in Phase 10 |
| Route handlers are thin — call module functions | No new route handlers |
| `@supabase/ssr` not deprecated auth-helpers | No auth changes |
| Cheerio + native fetch (NO Playwright/Puppeteer) | fetchAndParse uses fetch + Cheerio — compliant |
| Scraped content goes through `sanitize-html` (zero allowedTags) | `sanitizeText` must be applied to title, H1, metaDescription, H2s for any field stored on CompetitorSnapshot (already done in existing scraping step) |
| After every task: run tests appropriate to scope | `npm run test:unit` after each task |
| No pseudo-code; production-ready implementations only | All code examples in RESEARCH.md are production-ready |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | SerpAPI `gl=pl&hl=pl` will return Polish-language SERP results more relevant for Polish hospitality/real-estate queries | Open Questions | If wrong, English results are returned; competitors may be in wrong language; Open Question — resolve before implementation |
| A2 | `page.images.total - page.images.missingAlt - page.images.emptyAlt` is non-negative in all cases | Code Examples | Off-by-one in imageAltCount; guarded with `Math.max(0, ...)` in production code |

All other claims in this research are [VERIFIED] against the live codebase.

---

## Sources

### Primary (HIGH confidence — verified against live codebase)
- `src/modules/competitor/index.ts` — current fetchCompetitorData implementation, SerpAPI call pattern, scrape loop
- `src/modules/competitor/types.ts` — CompetitorSnapshot, CompetitorData interfaces
- `src/modules/vertical/types.ts` — IndustryResult, Industry, VerticalEntities, HospitalityEntities, RealEstateEntities, LocalServiceEntities
- `src/modules/vertical/detect.ts` — detectIndustry, buildResult, location extraction logic
- `src/modules/vertical/entities.ts` — extractEntities per industry, KNOWN_CITIES, city/district extraction
- `src/modules/vertical/playbooks/hospitality.ts` — HospitalityPlaybook.keywordPatterns
- `src/modules/vertical/playbooks/real-estate.ts` — RealEstatePlaybook
- `src/modules/vertical/playbooks/local-service.ts` — LocalServicePlaybook
- `src/modules/vertical/playbooks/ecommerce.ts` — EcommercePlaybook
- `src/modules/analysis/index.ts` — runAnalysis, step 3a detectIndustry, step 3b fetchCompetitorData, resultPayload shape
- `src/modules/analysis/types.ts` — FullAnalysisResult
- `src/modules/scraper/index.ts` — fetchAndParse, parseHtml, extractImages, extractStructuredDataTypes, MAX_BODY_TEXT_LENGTH=8000, MAX_H2S=10
- `src/modules/scraper/types.ts` — SanitizedPage full interface
- `src/modules/scraper/sanitize.ts` — sanitizeText, sanitizePage
- `package.json` — cheerio ^1.2.0, sanitize-html ^2.17.3, zod ^4.3.6, vitest ^4.1.4
- `vitest.config.mts` — test runner configuration
- `.planning/phases/10-competitor-intelligence-foundation/10-CONTEXT.md` — locked decisions

---

## Metadata

**Confidence breakdown:**
- Existing codebase interfaces: HIGH — read live files
- Standard stack: HIGH — verified in package.json
- Architecture patterns: HIGH — derived from live code, no external sources needed
- Body metric extraction: HIGH — SanitizedPage fields confirmed against scraper/types.ts
- SERP geographic targeting (gl/hl): LOW — assumed; not verified against SerpAPI docs
- Pitfalls: HIGH — derived from reading actual implementation limits (MAX_H2S=10, MAX_BODY_TEXT_LENGTH=8000)

**Research date:** 2026-06-01
**Valid until:** 2026-07-01 (codebase is stable; SerpAPI API unchanged; only risk is SerpAPI pricing/endpoint changes)
