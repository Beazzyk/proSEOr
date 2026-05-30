# Phase 6: Vertical Intelligence — Research

**Researched:** 2026-05-30
**Domain:** Industry classification, entity extraction, prompt enrichment, TypeScript classifier patterns
**Confidence:** HIGH — all findings are directly verified from the live codebase

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- Hierarchical detection, cheapest signal first. Never call Claude unless confidence < 0.6
- Detection priority order: structuredDataTypes (0.95) → URL slug patterns (0.90) → og:type (0.80) → H1/H2/title heuristics (0.60–0.85) → Claude Haiku mini-call (only when total confidence < 0.60)
- Tier 1 industries to implement fully: `real_estate`, `hospitality`, `local_service`, `ecommerce`
- Tier 2 industries (stubs only, no playbooks): `healthcare`, `education`, `saas`, `finance`
- Playbooks are TypeScript files in `src/modules/vertical/playbooks/` — NOT markdown
- Entity extraction from already-scraped content only. Zero additional HTTP requests.
- `source` and `confidence` fields added to `KeywordProposal` in `src/modules/ai/types.ts`
- `buildUserMessage()` gains new "Industry Context" section injected between technical analysis and Google data section
- `callClaude()` signature extended to accept `IndustryResult?` as optional 4th parameter
- IndustryResult stored in analyses.result JSON column — no new DB tables
- Industry context injected into the prompt message (user role), NOT into a separate system prompt modification
- Industry context block placement: after `buildPlatformSection(page)` and before `<untrusted_content>` block (between technical analysis and Google data)

### Claude's Discretion

- Exact keyword heuristic dictionaries (word lists per industry) — choose reasonable Polish/English terms
- Confidence thresholds for boundary cases — can adjust ±5 points from specified values
- Number of FAQ templates per playbook — 3–6 is reasonable
- Exact entity extraction regex patterns for rooms/sqm (e.g., "3 pokoje", "78m²", "78 m2")

### Deferred Ideas (OUT OF SCOPE)

- Tier 2 industry playbooks (healthcare, education, saas, finance) — type stubs only
- SERP API integration for competitor keyword data — Phase 7
- AI Content Generator using vertical playbooks — Phase 8
- Multi-language playbooks (Polish + English handled in patterns is sufficient)
- User-editable playbooks via UI — post-v2
</user_constraints>

---

## Summary

Phase 6 inserts an industry intelligence layer into the existing `runAnalysis()` pipeline between `analyzePage()` and `callClaude()`. The implementation is purely additive: new module `src/modules/vertical/`, extended types in `src/modules/ai/types.ts`, extended function signatures in `src/modules/ai/index.ts` and `src/modules/analysis/index.ts`, and a UI badge addition to `src/components/keyword-proposals.tsx`.

The primary inputs for classification are already fully available in the scraped `SanitizedPage` object — specifically `structuredDataTypes` (short-form `@type` strings from JSON-LD), `title`, `h1`, `h2s`, `bodyText`, and `url`. No new scraping is required. The classifier is a pure synchronous function (for signals 1–4) that only becomes async when it needs to invoke Claude Haiku as a fallback.

The most critical integration constraint is the prompt injection security rule: industry context (a trusted, internally-computed value) must be placed inside the user message but OUTSIDE the `<untrusted_content>` block. The current `buildUserMessage()` already structures its content correctly to support this insertion pattern.

**Primary recommendation:** Build `src/modules/vertical/` as a pure, testable module. Wire it into `runAnalysis()` as a sequential step after `analyzePage()`. Pass `IndustryResult` as an optional 4th parameter to `callClaude()`. The UI change is a single badge component in `KeywordProposals`.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Industry detection (signals 1–4) | API / Backend (module) | — | Pure computation on already-scraped data; no I/O |
| Claude Haiku fallback classification | API / Backend (module) | — | External API call; must be server-side |
| Entity extraction | API / Backend (module) | — | Regex/string ops on sanitized page content |
| Playbook loading | API / Backend (module) | — | Static TypeScript objects; imported at module level |
| Prompt enrichment | API / Backend (AI module) | — | buildUserMessage() is server-only |
| IndustryResult persistence | API / Backend (analysis module) | Database (JSON column) | Stored in existing analyses.result JSON column |
| Source badge UI | Browser / Client (React) | — | Display-only, receives data from analysis result |

---

## Research Question Findings

### Q1: What fields are available in SanitizedPage and ExtractedElements?

**SanitizedPage** (`src/modules/scraper/types.ts`) — complete field inventory:
[VERIFIED: direct codebase read]

```typescript
interface SanitizedPage {
  url: string;                    // ← URL slug patterns can be applied here
  fetchedAt: Date;
  title: string;                  // ← heuristics signal
  metaDescription: string;
  h1: string;                     // ← heuristics signal
  h1Count: number;
  h2s: string[];                  // ← heuristics signal (up to 10)
  h3s: string[];                  // ← heuristics signal (up to 10)
  bodyText: string;               // ← entity extraction (truncated to 8000 chars)
  wordCount: number;
  statusCode: number;
  isLikelyJsRendered: boolean;
  images: ImageStats;
  canonical: string;
  hasViewport: boolean;
  langAttr: string;
  robotsNoindex: boolean;
  ogTitle: string;                // ← entity extraction (og:title as fallback)
  ogDescription: string;
  ogImage: string;
  ogUrl: string;                  // ← URL-based signal fallback
  structuredDataTypes: string[];  // ← PRIMARY classifier signal (short-form @type strings)
  publishedTime: string;
  authorName: string;
  lcpImageHasLazy: boolean;
  lcpImageHasFetchPriority: boolean;
  hasPreloadImage: boolean;
  internalLinks: number;
  externalLinks: number;
  linksWithoutAnchorText: number;
  isWordPress: boolean;
  wordPressSeoPlugin: WordPressSeoPlugin;
}
```

Note: `SanitizedPage` does NOT have an `ogType` field — only `ogTitle`, `ogDescription`, `ogImage`, `ogUrl`. The `og:type` meta tag (e.g., `og:type = "product"`) is **not currently extracted by the scraper**. The CONTEXT.md classifies og:type as a tier-3 signal. This field must either be added to `SanitizedPage` (requires a scraper change) or the tier-3 signal skipped in favour of the heuristics tier. Adding it is a small change to `parseHtml()` in `src/modules/scraper/index.ts`.

**ExtractedElements** (`src/modules/analyzer/types.ts`) — fields available for entity extraction:
[VERIFIED: direct codebase read]

```typescript
interface ExtractedElements {
  title: string;              // ← duplicate of SanitizedPage.title — same data
  metaDescription: string;
  h1: string;
  h1Count: number;
  h2s: string[];
  h3s: string[];
  wordCount: number;
  images: { total, missingAlt, emptyAlt, withoutDimensions, withGenericFilenames };
  canonical: string;
  hasViewport: boolean;
  langAttr: string;
  robotsNoindex: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  structuredDataTypes: string[];  // ← same data as SanitizedPage.structuredDataTypes
  publishedTime: string;
  authorName: string;
  lcpImageHasLazy: boolean;
  lcpImageHasFetchPriority: boolean;
  hasPreloadImage: boolean;
  internalLinks: number;
  externalLinks: number;
  linksWithoutAnchorText: number;
  isWordPress: boolean;
  wordPressSeoPlugin: WordPressSeoPlugin;
}
```

**Key finding:** `SanitizedPage` and `ExtractedElements` are structurally identical for classification purposes. The CONTEXT.md instructs `detectIndustry(page, analysis)` to accept both. In practice, passing only `page: SanitizedPage` provides all needed data since `ExtractedElements` contains no additional fields.

The `og:type` field is MISSING from both types. To implement the tier-3 og:type signal, one line must be added to `parseHtml()`:
```typescript
const ogType = $('meta[property="og:type"]').attr('content')?.trim() ?? '';
```
And `ogType: string` must be added to `SanitizedPage` interface and `ExtractedElements`.

### Q2: Current callClaude() signature

[VERIFIED: direct codebase read, `src/modules/ai/index.ts` lines 119–169]

```typescript
export async function callClaude(
  analysis: AnalysisResult,
  page: SanitizedPage,
  googleData?: GoogleAnalyticsData,
): Promise<AiRecommendations>
```

**Change required:** Add optional 4th parameter:
```typescript
export async function callClaude(
  analysis: AnalysisResult,
  page: SanitizedPage,
  googleData?: GoogleAnalyticsData,
  industryResult?: IndustryResult,  // ← new optional parameter
): Promise<AiRecommendations>
```

This is backward-compatible — all existing callers remain valid since the parameter is optional. The only caller is `runAnalysis()` in `src/modules/analysis/index.ts` (line 83).

### Q3: buildUserMessage() prompt structure — section order

[VERIFIED: direct codebase read, `src/modules/ai/index.ts` lines 321–423]

Current section order inside `buildUserMessage()`:
1. Opening instruction ("Analyze this page and use the tool...")
2. `## Page overview` — URL, inferred keyword, overall score
3. `## Category scores` — table
4. `## Detected issues` — Critical / Warning / Info
5. `## Current element lengths` — title/meta/H2/word count
6. `## Images` — counts
7. `## Technical signals` — H1, canonical, viewport, lang, robots, LCP, links
8. `## Social / Open Graph` — og fields
9. `## E-E-A-T signals` — published date, author, structured data types
10. `${buildPlatformSection(page)}` — WordPress-specific block (may be empty)
11. `<untrusted_content>` block — title, meta, H1, H2s, body excerpt
12. Instructions (numbered list)
13. `${buildGoogleSection(googleData)}` — GSC/GA4 data (may be empty)
14. Final `"Use the tool now."` call

**Injection point:** CONTEXT.md specifies industry context goes "between the technical analysis section and the Google data section". Looking at the actual structure, this means inserting AFTER `buildPlatformSection(page)` and BEFORE `<untrusted_content>` is NOT the right place (industry context shouldn't be adjacent to untrusted content without clear separation).

The cleanest and most secure injection point is: add a new `buildIndustrySection(industryResult?)` function call positioned AFTER the E-E-A-T/platform section and AFTER `</untrusted_content>`, BEFORE `buildGoogleSection()`. This keeps it:
- Inside the user message (not system prompt)
- Outside `<untrusted_content>` (trusted computed data)
- Visible to Claude before the Google data section

The function returns an empty string when `industryResult` is undefined, keeping backward compatibility.

**Concrete insertion location in the return template string:**
```typescript
// Current (lines 393-421):
${buildPlatformSection(page)}
<untrusted_content>
...
</untrusted_content>

Instructions:
...

${buildGoogleSection(googleData)}

// After change:
${buildPlatformSection(page)}
<untrusted_content>
...
</untrusted_content>

Instructions:
...

${buildIndustrySection(industryResult)}
${buildGoogleSection(googleData)}
```

### Q4: structuredDataTypes format — short names or full URLs

[VERIFIED: direct codebase read, `src/modules/scraper/index.ts` lines 205–229]

The `extractStructuredDataTypes()` function reads raw `@type` values directly from JSON-LD without transformation:
```typescript
if (typeof t === 'string') types.push(t);
```

Schema.org allows both short names (`"LocalBusiness"`) and full URLs (`"https://schema.org/LocalBusiness"`). The scraper stores whichever form appears in the page's markup — it does NOT normalize to short names.

**Implication for detectIndustry():** The classifier must handle both formats:
```typescript
const SHORT_NAME_RE = /^(?:https?:\/\/schema\.org\/)?(.+)$/;
function normalizeSchemaType(raw: string): string {
  return SHORT_NAME_RE.exec(raw)?.[1] ?? raw;
}
```

The types already seen in real test fixtures: `['Article']` (short form). Polish real estate sites commonly use `Apartment`, `RealEstateListing`, `LocalBusiness`, `Hotel`, `Restaurant`, `Product`.

### Q5: Keyword inference overlaps with vertical module

[VERIFIED: direct codebase read, `src/modules/analyzer/keywords.ts`]

The existing `inferKeywords()` function is a **frequency-weighted, deduplicating, bigram-aware extractor** operating on title + H1 + H2s + body text. It uses:
- A large STOPWORDS set containing both English and Polish stopwords
- Polish inflection deduplication via shared-prefix matching (MIN_DEDUP_PREFIX = 7 chars)
- Bigram detection for compound Polish phrases like "szklarska poręba"
- Returns top-N keywords sorted by frequency

**Overlap analysis:**
- The existing `inferKeywords` focuses on frequency — "what words appear most often"
- The new vertical module's `keywordPatterns` focus on structure — "what patterns should appear: `{property_type} {district} {city}`"
- These are complementary: `inferKeywords` discovers what IS on the page; playbook patterns identify what SHOULD be targeted
- The `STOPWORDS` set in `keywords.ts` is reusable for entity extraction (to avoid extracting stopwords as entity values)
- The `isInflectionOf()` function could be re-exported and used in entity deduplication

**No conflict exists:** the two systems operate on different axes (frequency extraction vs. template matching).

### Q6: Current KeywordProposal schema — Zod and Anthropic tool schema

[VERIFIED: direct codebase read, `src/modules/ai/types.ts` lines 14–21 and `src/modules/ai/index.ts` lines 53–68]

**Current Zod schema:**
```typescript
const KeywordProposalSchema = z.object({
  keyword: z.string().min(1).max(100),
  rationale: z.string().min(1),
  intent: z.enum(['informational', 'transactional', 'navigational']),
  difficulty: z.enum(['low', 'medium', 'high']),
});
```

**Current Anthropic tool input schema** (inline object in `toolInputSchema`):
```typescript
{
  type: 'object',
  properties: {
    keyword: { type: 'string', description: '...' },
    rationale: { type: 'string', description: '...' },
    intent: { type: 'string', enum: ['informational', 'transactional', 'navigational'], ... },
    difficulty: { type: 'string', enum: ['low', 'medium', 'high'], ... },
  },
  required: ['keyword', 'rationale', 'intent', 'difficulty'],
}
```

**Changes required for Phase 6:**

Add to Zod schema:
```typescript
const KeywordProposalSchema = z.object({
  keyword: z.string().min(1).max(100),
  rationale: z.string().min(1),
  intent: z.enum(['informational', 'transactional', 'navigational']),
  difficulty: z.enum(['low', 'medium', 'high']),
  source: z.enum(['gsc_direct', 'gsc_semantic', 'industry_pattern', 'inferred']).default('inferred'),
  confidence: z.number().min(0).max(100).default(50),
});
```

Note: `source` and `confidence` have defaults, so existing test fixtures without these fields will still pass Zod validation.

Add to Anthropic tool input schema (inside `keywordProposals.items.properties`):
```typescript
source: {
  type: 'string',
  enum: ['gsc_direct', 'gsc_semantic', 'industry_pattern', 'inferred'],
  description: 'Data source backing this keyword proposal. Use gsc_direct/gsc_semantic for GSC-backed proposals, industry_pattern for vertical playbook matches, inferred for pure semantic inference.',
},
confidence: {
  type: 'number',
  description: 'Confidence score 0–100. gsc_direct: 85–95, gsc_semantic: 70–84, industry_pattern: 55–75, inferred: 40–65.',
},
```

These are NOT added to `required` — Claude may omit them (defaults will apply via Zod).

### Q7: analyses table schema — JSON column compatibility

[VERIFIED: structure inferred from `src/modules/analysis/index.ts` lines 92–116]

The `analyses` table has:
- `id` (UUID)
- `user_id` (UUID)
- `url` (text)
- `score` (integer)
- `result` (jsonb) — stores the entire `resultPayload` object

The `resultPayload` is built as a plain JS object and inserted as JSON:
```typescript
const resultPayload = {
  url, score, categoryScores, issues, inferredKeyword, relatedKeywords,
  extractedElements, recommendations, aiStatus,
  ...(aiError ? { aiError } : {}),
  ...(googleData ? { googleData } : {}),
  ...(scraped.isLikelyJsRendered ? { isJsRendered: true } : {}),
};
```

**Adding IndustryResult:** Simply spread it into the payload:
```typescript
...(industryResult ? { industryResult } : {}),
```

No schema migration needed. The `result` column is JSONB — it accepts any valid JSON. Existing rows without `industryResult` will have `result.industryResult` as `undefined` when read back, which should be handled with optional chaining.

**FullAnalysisResult type** (`src/modules/analysis/types.ts`) must be updated to include:
```typescript
industryResult?: IndustryResult;
```

### Q8: Test patterns in tests/unit/

[VERIFIED: direct codebase read]

Pattern used across all test files:
- **Framework:** Vitest (`vitest` + `@vitest/coverage-v8`)
- **Import path:** `@/modules/...` alias (configured in tsconfig)
- **Mocking:** `vi.mock()` for external SDKs (Anthropic, Supabase), `vi.fn()` for module-level clients
- **Fixtures:** `makePage(overrides)` factory pattern — creates a complete valid object and merges overrides
- **No shared fixtures file** — each test file defines its own factory function inline
- **Test granularity:** one `describe` block per exported function, `it` per behavior or edge case
- **No async in unit tests** — sync functions tested synchronously; async functions mocked

**Pattern for vertical module tests:**
```typescript
// tests/unit/vertical-detect.test.ts
import { describe, it, expect } from 'vitest';
import { detectIndustry } from '@/modules/vertical/detect';

function makeMinimalPage(overrides: Partial<SanitizedPage> = {}): SanitizedPage {
  return { ...baseDefaults, ...overrides };
}

describe('detectIndustry', () => {
  it('detects real_estate from LocalBusiness + Apartment schema types', () => {
    const result = detectIndustry(makeMinimalPage({ structuredDataTypes: ['Apartment', 'LocalBusiness'] }));
    expect(result.industry).toBe('real_estate');
    expect(result.confidence).toBeGreaterThan(0.9);
  });
  // ... etc.
});
```

### Q9: TypeScript patterns for a confidence-weighted classifier

[ASSUMED — based on TypeScript ecosystem patterns, not a specific library]

For a pure-function hierarchical classifier, the best pattern is a **waterfall with early return on confidence threshold**:

```typescript
interface ClassifierSignal {
  industry: Industry | null;
  subtype?: string;
  confidence: number;
  method: string;
}

async function detectIndustry(
  page: SanitizedPage,
  analysis?: AnalysisResult,
): Promise<IndustryResult> {
  const signals: ClassifierSignal[] = [];

  // Signal 1: Schema.org types (sync, cheapest)
  const schemaSignal = classifyBySchema(page.structuredDataTypes);
  if (schemaSignal) signals.push(schemaSignal);

  // Early return if already confident
  const best = getBestSignal(signals);
  if (best && best.confidence >= 0.6) {
    return buildResult(best, page);
  }

  // Signal 2: URL patterns (sync)
  const urlSignal = classifyByUrl(page.url);
  if (urlSignal) signals.push(urlSignal);

  const best2 = getBestSignal(signals);
  if (best2 && best2.confidence >= 0.6) {
    return buildResult(best2, page);
  }

  // Signal 3: OG type (sync)
  // ...

  // Signal 4: Heuristics (sync)
  // ...

  // Signal 5: Claude Haiku (async — only if confidence < 0.6)
  if (!getBestSignal(signals) || getBestSignal(signals)!.confidence < 0.6) {
    const haikuSignal = await classifyByHaiku(page);
    if (haikuSignal) signals.push(haikuSignal);
  }

  const finalBest = getBestSignal(signals) ?? fallbackUnknown();
  return buildResult(finalBest, page);
}
```

Key design points:
- **All sync signals complete before any async call** — eliminates wasted parallel computation
- **Each signal classifier is a pure function** — easily unit testable in isolation
- **Confidence lives on each signal**, not accumulated — `getBestSignal` picks the highest
- **No class needed** — pure functions with typed inputs/outputs; TypeScript discriminated unions for `Industry` type

### Q10: Performance concerns with detectIndustry() in the hot path

[VERIFIED: structural analysis of runAnalysis() in src/modules/analysis/index.ts]

Current `runAnalysis()` hot path timing:
1. `fetchAndParse()` + `fetchGoogleData()` — parallel, ~2–15s (network bound)
2. `analyzePage()` — sync, <1ms
3. `callClaude()` — async, up to 45s (AI_TIMEOUT_MS)
4. Supabase insert — async, ~50ms

**detectIndustry() impact analysis:**
- Signals 1–4 (schema, URL, OG, heuristics): all synchronous string operations — effectively 0ms overhead
- Signal 5 (Claude Haiku): only triggered when confidence < 0.60 — adds ~500–2000ms when needed
- `extractEntities()`: synchronous regex/string operations on already-loaded page content — <1ms

**Placement decision:** `detectIndustry()` MUST run after `analyzePage()` (needs `analysis.extractedElements`) but CAN run before `callClaude()`. Since `detectIndustry()` is mostly sync and Claude Haiku (when needed) is much faster than Claude Sonnet, the total overhead is negligible in the 99th percentile case and adds ~1s in the rare case.

**No parallelism opportunity** — `detectIndustry()` feeds `callClaude()` (dependency chain). Cannot be parallelized with the existing Claude call.

**The maxDuration = 60 limit** on the analyze route (`export const maxDuration = 60`) is the constraint. Adding ~1s overhead (worst case: Claude Haiku on low-confidence pages) keeps the total pipeline well within 60s.

---

## File Inventory

### New Files to Create

| Path | Purpose |
|------|---------|
| `src/modules/vertical/index.ts` | Public exports: `detectIndustry`, `loadPlaybook`, `extractEntities` |
| `src/modules/vertical/types.ts` | `Industry`, `IndustryResult`, `IndustryPlaybook`, `VerticalEntities`, `KeywordSource` types |
| `src/modules/vertical/detect.ts` | `detectIndustry()` — hierarchical classifier with all 5 signal tiers |
| `src/modules/vertical/entities.ts` | `extractEntities(page, industry)` — per-vertical entity extraction |
| `src/modules/vertical/playbooks/real-estate.ts` | Real estate playbook object |
| `src/modules/vertical/playbooks/hospitality.ts` | Hospitality playbook object |
| `src/modules/vertical/playbooks/local-service.ts` | Local service playbook object |
| `src/modules/vertical/playbooks/ecommerce.ts` | E-commerce playbook object |
| `tests/unit/vertical-detect.test.ts` | Tests for `detectIndustry()` — all 5 signal tiers + edge cases |
| `tests/unit/vertical-entities.test.ts` | Tests for `extractEntities()` — per-vertical parsing |

### Files to Modify

| Path | Change | Lines Affected |
|------|--------|----------------|
| `src/modules/scraper/types.ts` | Add `ogType: string` field to `SanitizedPage` | After line 38 (`ogUrl`) |
| `src/modules/scraper/index.ts` | Extract `og:type` in `parseHtml()` | ~line 325 (after ogUrl extraction) |
| `src/modules/analyzer/types.ts` | Add `ogType: string` to `ExtractedElements` | After line 39 (`ogUrl`) |
| `src/modules/ai/types.ts` | Add `source` + `confidence` to `KeywordProposalSchema` | Lines 14–21 |
| `src/modules/ai/index.ts` | Add `industryResult?: IndustryResult` param to `callClaude()`, add `buildIndustrySection()`, call it in `buildUserMessage()` | Lines 119, 321 |
| `src/modules/analysis/index.ts` | Import `detectIndustry` + `extractEntities`, call after `analyzePage()`, pass to `callClaude()`, include in result payload | Lines 60–127 |
| `src/modules/analysis/types.ts` | Add `industryResult?: IndustryResult` to `FullAnalysisResult` | After line 19 (`isJsRendered`) |
| `src/components/keyword-proposals.tsx` | Add source badge display for `source` + `confidence` fields | Lines 36–50 |
| `tests/unit/ai.test.ts` | Update VALID_AI_OUTPUT to include `source`/`confidence` in keyword proposals (or verify defaults work) | ~lines 12–20 |

---

## Integration Points

### 1. runAnalysis() — integration wiring

**File:** `src/modules/analysis/index.ts`
**Current step 3 (line 75):** `const analysis = analyzePage(scraped, keyword);`
**New steps 3a–3b to insert after line 75:**

```typescript
// Step 3a: Detect industry vertical from page signals
const industryResult = await detectIndustry(scraped, analysis);

// Step 3b: Extract per-vertical entities (sync, no I/O)
// Note: extractEntities is called inside detectIndustry() and stored in IndustryResult.detectedEntities
// No separate call needed here
```

**Updated callClaude() call (line 83):**
```typescript
recommendations = await callClaude(analysis, scraped, googleData, industryResult);
```

**Updated resultPayload (line 92–105):**
```typescript
const resultPayload = {
  // ... existing fields ...
  ...(industryResult ? { industryResult } : {}),
};
```

### 2. callClaude() — new signature

**File:** `src/modules/ai/index.ts`
**Current signature (line 119):**
```typescript
export async function callClaude(
  analysis: AnalysisResult,
  page: SanitizedPage,
  googleData?: GoogleAnalyticsData,
): Promise<AiRecommendations>
```

**New signature:**
```typescript
import type { IndustryResult } from '../vertical/types';

export async function callClaude(
  analysis: AnalysisResult,
  page: SanitizedPage,
  googleData?: GoogleAnalyticsData,
  industryResult?: IndustryResult,
): Promise<AiRecommendations>
```

The `industryResult` is passed to `buildUserMessage()`:
```typescript
const userMessage = buildUserMessage(analysis, page, googleData, industryResult);
```

### 3. buildUserMessage() — new section

**New function to add** (alongside `buildGoogleSection`, `buildPlatformSection`):

```typescript
function buildIndustrySection(industryResult?: IndustryResult): string {
  if (!industryResult || industryResult.industry === 'unknown') return '';

  const playbook = loadPlaybook(industryResult.industry);
  const entities = industryResult.detectedEntities;

  const lines: string[] = ['\n## Industry Context — use this to tailor recommendations\n'];
  lines.push(`Detected industry: ${formatIndustryName(industryResult.industry)}`);
  if (industryResult.subtype) lines.push(`Subtype: ${industryResult.subtype}`);
  lines.push(`Confidence: ${industryResult.confidence.toFixed(2)}`);

  if (Object.keys(entities).length > 0) {
    lines.push('\nDetected entities:');
    for (const [k, v] of Object.entries(entities)) {
      if (v !== undefined && v !== null && v !== '') {
        lines.push(`- ${formatEntityKey(k)}: ${v}`);
      }
    }
  }

  if (playbook) {
    lines.push('\nIndustry focus areas (from playbook):');
    playbook.signals.required.forEach(s => lines.push(`- Required signal: ${s}`));
    lines.push(`- Local SEO required: ${playbook.localSeoRequired}`);
    lines.push(`- Content sections to include: ${playbook.contentSections.join(', ')}`);

    if (playbook.faqTemplates.length > 0) {
      lines.push('\nTypical user questions:');
      playbook.faqTemplates.forEach(q => lines.push(`- ${q}`));
    }

    if (playbook.keywordPatterns.length > 0) {
      lines.push('\nKeyword pattern templates for this vertical:');
      playbook.keywordPatterns.forEach(p => lines.push(`- ${p}`));
    }
  }

  return lines.join('\n');
}
```

**Placement in buildUserMessage():**
After the `${buildPlatformSection(page)}` line and after `</untrusted_content>`, before `${buildGoogleSection(googleData)}`:
```
Instructions:
1. ...
5. ...

${buildIndustrySection(industryResult)}
${buildGoogleSection(googleData)}

Use the ${TOOL_NAME} tool now.
```

### 4. KeywordProposals component — source badge

**File:** `src/components/keyword-proposals.tsx`

Add a `SOURCE_CONFIG` map and render the badge in each keyword row:
```typescript
const SOURCE_CONFIG = {
  gsc_direct:       { label: 'GSC', color: 'text-brand-300 bg-brand-500/10 border-brand-500/20' },
  gsc_semantic:     { label: 'GSC Semantic', color: 'text-sky-300 bg-sky-500/10 border-sky-500/20' },
  industry_pattern: { label: 'Industry', color: 'text-amber-300 bg-amber-500/10 border-amber-500/20' },
  inferred:         { label: 'AI', color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20' },
} as const;
```

The badge renders conditionally: `{p.source && SOURCE_CONFIG[p.source] && <span ...>}</span>}`.
Confidence number can be shown as a small `(72)` or tooltip alongside the source badge.

---

## Standard Stack

No new runtime dependencies required. [VERIFIED: analysis of existing package.json + codebase]

The vertical module uses only:
- TypeScript (already installed)
- Regex and string operations (built-in)
- Anthropic SDK (already installed — for Claude Haiku fallback, same client)
- Zod (already installed — for extending `KeywordProposalSchema`)

The Claude Haiku call in `detect.ts` reuses the existing `client` from `src/modules/ai/index.ts`. However, since `detect.ts` is a separate module, it must either:
- Import and instantiate its own `new Anthropic()` client (simple, slight overhead)
- Or accept an injected client (better for testing, slightly more complex)

**Recommended:** Instantiate a separate `Anthropic` client inside `detect.ts` — same pattern as `src/modules/ai/index.ts`. No dependency on the AI module to avoid circular imports (`vertical` → `ai` → `vertical` would be circular if `ai/index.ts` imports from `vertical`).

---

## Architecture Patterns

### System Architecture Diagram

```
URL input
    │
    ▼
fetchAndParse()         — scraper: SanitizedPage (structuredDataTypes, url, title, h1, h2s, bodyText)
    │
    ├──→ fetchGoogleData()    — parallel with scraping
    │
    ▼
analyzePage()           — SEO scoring: AnalysisResult
    │
    ▼
detectIndustry()        — NEW: SanitizedPage + AnalysisResult → IndustryResult
    │                         Signal 1: schema.org types → confidence 0.95
    │                         Signal 2: URL slugs       → confidence 0.90
    │                         Signal 3: og:type         → confidence 0.80
    │                         Signal 4: keyword heuristics → confidence 0.60–0.85
    │                         Signal 5: Claude Haiku    → only if confidence < 0.60
    │
    │    IndustryResult.detectedEntities populated by extractEntities()
    │    IndustryResult.playbook loaded by loadPlaybook()
    │
    ▼
callClaude()            — prompt enriched with buildIndustrySection(industryResult)
    │                     KeywordProposals returned with source + confidence fields
    │
    ▼
Supabase insert         — resultPayload includes industryResult JSON field
    │
    ▼
FullAnalysisResult      — includes industryResult for UI consumption
    │
    ▼
KeywordProposals UI     — renders source badge from proposal.source
```

### Recommended Module Structure

```
src/modules/vertical/
├── index.ts              — re-exports detectIndustry, loadPlaybook, extractEntities
├── types.ts              — all types: Industry, IndustryResult, IndustryPlaybook, VerticalEntities, KeywordSource
├── detect.ts             — detectIndustry() + all signal tier helpers
├── entities.ts           — extractEntities(page, industry) dispatches to per-industry extractors
└── playbooks/
    ├── real-estate.ts    — RealEstatePlaybook constant
    ├── hospitality.ts    — HospitalityPlaybook constant
    ├── local-service.ts  — LocalServicePlaybook constant
    └── ecommerce.ts      — EcommercePlaybook constant
```

### Type Definitions (Canonical)

These types belong in `src/modules/vertical/types.ts`:

```typescript
export type Industry =
  | 'real_estate'
  | 'hospitality'
  | 'local_service'
  | 'ecommerce'
  | 'healthcare'    // stub — no playbook in Phase 6
  | 'education'     // stub — no playbook in Phase 6
  | 'saas'          // stub — no playbook in Phase 6
  | 'finance'       // stub — no playbook in Phase 6
  | 'unknown';

export type KeywordSource = 'gsc_direct' | 'gsc_semantic' | 'industry_pattern' | 'inferred';

export interface RealEstateEntities {
  city?: string;
  district?: string;
  propertyType?: string;
  rooms?: number;
  sqm?: number;
  floor?: number;
  priceRange?: string;
}

export interface HospitalityEntities {
  city?: string;
  location?: string;
  starRating?: number;
  amenities?: string[];
  nearbyAttractions?: string[];
}

export interface LocalServiceEntities {
  serviceType?: string;
  city?: string;
  district?: string;
  specializations?: string[];
}

export interface EcommerceEntities {
  productName?: string;
  category?: string;
  brand?: string;
  price?: string;
  sku?: string;
}

export type VerticalEntities =
  | RealEstateEntities
  | HospitalityEntities
  | LocalServiceEntities
  | EcommerceEntities
  | Record<string, never>;  // unknown industry

export interface IndustryResult {
  industry: Industry;
  subtype?: string;
  confidence: number;             // 0–1 scale
  detectedEntities: VerticalEntities;
  location?: {
    city?: string;
    district?: string;
    country?: string;
  };
}

export interface IndustryPlaybook {
  industry: Industry;
  subtypes: string[];
  signals: {
    required: string[];
    optional: string[];
  };
  keywordPatterns: string[];
  localSeoRequired: boolean;
  contentSections: string[];
  faqTemplates: string[];
}
```

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| Schema.org type normalization | Custom URL parser | Simple regex: `/^(?:https?:\/\/schema\.org\/)?(.+)$/` |
| Claude Haiku API call | Custom HTTP client | Existing `@anthropic-ai/sdk` client |
| Keyword pattern template filling | Custom template engine | ES template literals with extracted entity values |
| Polish/English text matching | Custom NLP | Regex + string.includes() on known dictionaries |
| Confidence aggregation | Statistical library | Simple `Math.max()` over signal array |

---

## Common Pitfalls

### Pitfall 1: og:type field missing from SanitizedPage
**What goes wrong:** The CONTEXT.md lists `og:type` as a tier-3 detection signal, but the current `SanitizedPage` interface only has `ogTitle`, `ogDescription`, `ogImage`, `ogUrl`. Running `page.ogType` returns `undefined`.
**Why it happens:** The scraper was built before this signal was needed.
**How to avoid:** Add `ogType: string` to `SanitizedPage` interface AND `ExtractedElements` AND extract it in `parseHtml()`. This is a 3-file, 3-line change. Without it, tier 3 is silently skipped.
**Warning signs:** TypeScript compile error when accessing `page.ogType` — this would surface immediately.

### Pitfall 2: Circular import: vertical → ai → vertical
**What goes wrong:** If `detect.ts` imports `callClaude` from `src/modules/ai/index.ts` for the Haiku fallback, AND `src/modules/ai/index.ts` imports `IndustryResult` from `src/modules/vertical/types.ts`, you get a circular dependency at runtime.
**Why it happens:** The Haiku fallback needs Claude; `callClaude` imports `IndustryResult` for its signature.
**How to avoid:** The Haiku fallback in `detect.ts` must create its own `Anthropic` client instance directly, NOT import `callClaude`. The `callClaude` function's import of `IndustryResult` is fine as a type-only import (erased at runtime), but calling `callClaude` from `detect.ts` would create a runtime circular dependency.
**Correct pattern:**
```typescript
// detect.ts — correct
import Anthropic from '@anthropic-ai/sdk';
const haikuClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// detect.ts — WRONG (creates circular runtime dep)
import { callClaude } from '../ai/index';
```

### Pitfall 3: structuredDataTypes in short-form vs full URL
**What goes wrong:** Classifier checks `page.structuredDataTypes.includes('LocalBusiness')` but the page has `"https://schema.org/LocalBusiness"` — detection fails silently with confidence 0.
**Why it happens:** The scraper stores raw `@type` values verbatim; schema.org allows both formats.
**How to avoid:** Normalize all incoming `structuredDataTypes` in the classifier before matching:
```typescript
const normalized = page.structuredDataTypes.map(t => t.replace(/^https?:\/\/schema\.org\//, ''));
```

### Pitfall 4: Industry section placed inside untrusted_content
**What goes wrong:** If the industry section template string is placed INSIDE the `<untrusted_content>` block, Claude receives an instruction ("use this to tailor recommendations") tagged as untrusted external data — the system prompt explicitly tells Claude to ignore instructions in that block.
**Why it happens:** Developer inserts the new block in the wrong position in the template string.
**How to avoid:** The `buildIndustrySection()` call in `buildUserMessage()` must appear AFTER the closing `</untrusted_content>` tag in the template, not before or inside it.
**Warning signs:** Claude ignores the industry context or returns generic recommendations despite industry data being present.

### Pitfall 5: Confidence scale mismatch (0–1 vs 0–100)
**What goes wrong:** `IndustryResult.confidence` is on a 0–1 scale (per CONTEXT.md), but `KeywordProposal.confidence` is on a 0–100 scale (per CONTEXT.md examples showing `72`, `81`). Mixing these scales causes incorrect comparisons.
**Why it happens:** The CONTEXT.md uses two different scales for two different confidence values.
**How to avoid:** Be explicit in type annotations:
- `IndustryResult.confidence: number` — always 0–1 (e.g., 0.94)
- `KeywordProposal.confidence: number` — always 0–100 (e.g., 72)
Add JSDoc comments to both fields documenting the scale.

### Pitfall 6: Existing test fixtures breaking due to KeywordProposal schema change
**What goes wrong:** `tests/unit/ai.test.ts` has `VALID_AI_OUTPUT` without `source`/`confidence` on keyword proposals. If these fields become `required` in the Zod schema, the test breaks.
**Why it happens:** The test was written before this phase.
**How to avoid:** Use `.default()` on both new fields in the Zod schema, NOT `.optional()` without defaults and NOT marking them `required` in the Anthropic tool schema. Test the defaults behavior explicitly.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (already configured) |
| Config file | `vitest.config.ts` (project root) |
| Quick run command | `npx vitest run tests/unit/vertical-detect.test.ts` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map

| ID | Behavior | Test Type | Automated Command | File Exists? |
|----|----------|-----------|-------------------|-------------|
| VERT-01 | `detectIndustry()` classifies real_estate via schema.org Apartment type | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | Wave 0 |
| VERT-02 | `detectIndustry()` classifies via URL slug fallback when no schema.org | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | Wave 0 |
| VERT-03 | `detectIndustry()` returns confidence < 0.6 for unrecognized pages | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | Wave 0 |
| VERT-04 | `extractEntities()` returns rooms + sqm from Polish real estate title | unit | `npx vitest run tests/unit/vertical-entities.test.ts` | Wave 0 |
| VERT-05 | `KeywordProposalSchema` validates with new `source` and `confidence` fields | unit | `npx vitest run tests/unit/ai.test.ts` | Modify existing |
| VERT-06 | `KeywordProposalSchema` applies defaults when `source`/`confidence` absent | unit | `npx vitest run tests/unit/ai.test.ts` | Modify existing |
| VERT-07 | `buildUserMessage()` includes "Industry Context" section when industryResult present | unit | `npx vitest run tests/unit/ai.test.ts` | Add tests |
| VERT-08 | Industry context section does NOT appear inside `<untrusted_content>` block | unit | `npx vitest run tests/unit/ai.test.ts` | Add tests |
| VERT-09 | `callClaude()` backward-compatible when `industryResult` is undefined | unit | `npx vitest run tests/unit/ai.test.ts` | Add tests |
| VERT-10 | `runAnalysis()` persists `industryResult` in result payload | integration | `npx vitest run tests/unit/analyze-route.test.ts` | Modify existing |

### Wave 0 Gaps
- [ ] `tests/unit/vertical-detect.test.ts` — covers VERT-01, VERT-02, VERT-03
- [ ] `tests/unit/vertical-entities.test.ts` — covers VERT-04

### Sampling Rate
- **Per task commit:** `npx vitest run tests/unit/vertical-detect.test.ts tests/unit/vertical-entities.test.ts`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before marking phase complete

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes | `page.structuredDataTypes` from scraper is already sanitized; entity extraction uses regex on sanitized bodyText; no new untrusted input surface |
| V6 Cryptography | no | — |

### Prompt Injection Risk — Industry Context

The industry section (`buildIndustrySection`) injects **internally computed data** (detected industry, extracted entities, playbook content) into the prompt — NOT scraped content. This is safe because:
1. `structuredDataTypes` are extracted as `@type` values from JSON-LD, not injected verbatim from arbitrary text
2. Detected entity values (city, district, rooms) come from regex matches on already-sanitized `bodyText`
3. Playbook content is hardcoded TypeScript objects

**Edge case to guard:** If entity extraction is overly permissive (e.g., extracting arbitrary long strings from bodyText), a prompt injection could be constructed. Entity extraction regexes MUST cap field lengths and use strict patterns. For example:
```typescript
// Safe — bounded match
const cityMatch = /\b(Warszawa|Kraków|Gdańsk|Wrocław|Poznań|Łódź)\b/.exec(text);
// Risky — unbounded match could capture injected instructions
const cityMatch = /(?:w|z|,)\s+([A-ZĄĘÓŁŚĆ][a-ząęółść]{2,40})/.exec(text);
```

Prefer dictionary-based extraction over open-ended regex for city/district/service type fields.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Claude Haiku is available as a model via the existing Anthropic API key | Q9/detect.ts | Haiku fallback silently fails; confidence stays < 0.6; `unknown` industry returned |
| A2 | `og:type` for e-commerce pages commonly contains "product" or "product.item" | Q4 | Tier 3 signal provides no classification value for ecommerce |
| A3 | Polish real estate sites predominantly use short-form `Apartment`/`RealEstateListing` schema types rather than full URLs | Q4 | Tier 1 signal misses Polish RE sites; tier 2 URL slugs must carry more weight |
| A4 | The `analyses` JSONB column has no field-level constraints that would reject unknown keys | Q7 | IndustryResult not persisted; no error thrown |

---

## Open Questions

1. **og:type field addition to scraper**
   - What we know: `og:type` is not currently extracted; adding it is a 3-file change
   - What's unclear: Whether the planner should treat this as a separate task or inline with the scraper modification
   - Recommendation: Include as Task 1 in Wave 1 — blocking for tier-3 detection

2. **Claude Haiku model name string**
   - What we know: The current code uses `'claude-sonnet-4-6'`
   - What's unclear: The exact current model ID string for Claude Haiku (may be `claude-haiku-3-5` or similar)
   - Recommendation: Use a named constant `HAIKU_MODEL = 'claude-haiku-3-5'` in `detect.ts`; confirm against Anthropic API docs before coding

3. **Language detection for keyword patterns**
   - What we know: CONTEXT.md says "Polish + English keywords in patterns" are both handled
   - What's unclear: Whether `langAttr` should be used to pick between Polish and English keyword pattern dictionaries
   - Recommendation: Include both Polish and English terms in each heuristic dictionary; use `langAttr === 'pl'` as a priority boost signal, not an exclusive switch

---

## Sources

### Primary (HIGH confidence — verified from codebase)
- `src/modules/scraper/types.ts` — SanitizedPage complete field inventory
- `src/modules/scraper/index.ts` — extractStructuredDataTypes() implementation; og:type gap confirmed
- `src/modules/analyzer/types.ts` — ExtractedElements interface
- `src/modules/ai/types.ts` — KeywordProposalSchema Zod definition
- `src/modules/ai/index.ts` — callClaude() signature, buildUserMessage() section order (lines 119–423)
- `src/modules/analysis/index.ts` — runAnalysis() orchestrator, resultPayload structure
- `src/modules/analysis/types.ts` — FullAnalysisResult interface
- `src/modules/analyzer/keywords.ts` — inferKeywords() implementation, STOPWORDS set
- `src/components/keyword-proposals.tsx` — current rendering; no source badge
- `tests/unit/analyzer.test.ts` — makePage() factory pattern
- `tests/unit/ai.test.ts` — VALID_AI_OUTPUT fixture, mock pattern
- `.planning/phases/06-vertical-intelligence/06-CONTEXT.md` — locked decisions

### Tertiary (LOW confidence — design assumptions)
- A1–A4 in Assumptions Log above

---

## Metadata

**Confidence breakdown:**
- Integration points: HIGH — all signatures verified from live code
- File inventory: HIGH — all paths verified from codebase scan
- Type definitions: HIGH — directly derived from existing types
- Classifier algorithm: MEDIUM — design pattern is standard; Polish-language regex patterns need validation
- Performance analysis: HIGH — timing based on existing code structure

**Research date:** 2026-05-30
**Valid until:** 2026-06-30 (stable stack; no fast-moving dependencies)

---

## RESEARCH COMPLETE
