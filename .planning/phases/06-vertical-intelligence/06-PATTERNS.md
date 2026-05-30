# Phase 6: Vertical Intelligence — Pattern Map

**Mapped:** 2026-05-30
**Files analyzed:** 19 (10 new, 9 modified)
**Analogs found:** 19 / 19

---

## File Classification

| New / Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---------------------|------|-----------|----------------|---------------|
| `src/modules/vertical/types.ts` | model | transform | `src/modules/google/types.ts` | exact |
| `src/modules/vertical/index.ts` | module barrel | transform | `src/modules/google/index.ts` | exact |
| `src/modules/vertical/detect.ts` | service | transform | `src/modules/analyzer/keywords.ts` | role-match |
| `src/modules/vertical/entities.ts` | service | transform | `src/modules/analyzer/keywords.ts` | role-match |
| `src/modules/vertical/playbooks/real-estate.ts` | config | transform | `src/modules/google/types.ts` (constant objects) | partial |
| `src/modules/vertical/playbooks/hospitality.ts` | config | transform | `src/modules/google/types.ts` (constant objects) | partial |
| `src/modules/vertical/playbooks/local-service.ts` | config | transform | `src/modules/google/types.ts` (constant objects) | partial |
| `src/modules/vertical/playbooks/ecommerce.ts` | config | transform | `src/modules/google/types.ts` (constant objects) | partial |
| `tests/unit/vertical-detect.test.ts` | test | transform | `tests/unit/analyzer.test.ts` | exact |
| `tests/unit/vertical-entities.test.ts` | test | transform | `tests/unit/analyzer.test.ts` | exact |
| `src/modules/ai/types.ts` (modify) | model | transform | self — extend existing Zod schema | exact |
| `src/modules/ai/index.ts` (modify) | service | request-response | `src/modules/ai/index.ts` — `buildGoogleSection()` | exact |
| `src/modules/analysis/index.ts` (modify) | orchestrator | request-response | self — parallel to `callClaude()` step | exact |
| `src/modules/analysis/types.ts` (modify) | model | transform | self — extend `FullAnalysisResult` | exact |
| `src/modules/scraper/types.ts` (modify) | model | transform | self — Open Graph block pattern | exact |
| `src/modules/scraper/index.ts` (modify) | service | file-I/O | self — ogUrl extraction line | exact |
| `src/modules/analyzer/types.ts` (modify) | model | transform | self — Open Graph block pattern | exact |
| `src/components/keyword-proposals.tsx` (modify) | component | request-response | self — `INTENT_CONFIG` badge pattern | exact |

---

## Pattern Assignments

### `src/modules/vertical/types.ts` (model, transform)

**Analog:** `src/modules/google/types.ts`

**Imports pattern** — no imports needed for a pure-types file (lines 1–52 of google/types.ts show zero imports):
```typescript
// No imports — types file only exports interfaces and type aliases
```

**Core type pattern** — named interfaces + discriminated union (google/types.ts lines 1–51):
```typescript
export interface GscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  opportunity?: 'quick_win' | 'striking_distance' | 'low_ctr';
}

export interface GoogleAnalyticsData {
  gsc: GscPageData | null;
  ga4: Ga4PageData | null;
}
```

**Apply to `vertical/types.ts`:** Follow the same flat-interface pattern. Export each entity interface separately. Use a union type for `VerticalEntities` (same as `GscPageData | Ga4PageData | null` pattern). The canonical type definitions are already fully specified in RESEARCH.md `## Type Definitions (Canonical)` — copy them verbatim.

---

### `src/modules/vertical/index.ts` (module barrel, transform)

**Analog:** `src/modules/google/index.ts` (lines 1–5)

**Core barrel pattern** — named re-exports, types exported with `export type`:
```typescript
// src/modules/google/index.ts lines 1–5
export { buildAuthUrl, exchangeCode, revokeToken, GOOGLE_SCOPES } from './auth';
export { getValidAccessToken, saveTokens, deleteTokens, isConnected } from './token-store';
export { listGscSites, fetchGscData } from './gsc';
export { listGa4Properties, fetchGa4Data } from './ga4';
export type { GoogleTokens, GscSite, GscPageData, GscQueryRow, Ga4Property, Ga4PageData, GoogleAnalyticsData } from './types';
```

**Apply to `vertical/index.ts`:**
```typescript
export { detectIndustry } from './detect';
export { extractEntities } from './entities';
export { loadPlaybook } from './detect';   // or a separate loader if extracted
export type { Industry, IndustryResult, IndustryPlaybook, VerticalEntities, KeywordSource } from './types';
```

---

### `src/modules/vertical/detect.ts` (service, transform)

**Analog:** `src/modules/analyzer/keywords.ts`

**Imports pattern** (keywords.ts lines 1 — no imports; detect.ts needs Anthropic):
```typescript
import Anthropic from '@anthropic-ai/sdk';
import type { SanitizedPage } from '../scraper/types';
import type { AnalysisResult } from '../analyzer/types';
import type { Industry, IndustryResult } from './types';
import { loadPlaybook } from './detect';  // internal — or separate playbooks/index
import { extractEntities } from './entities';
```

**CRITICAL — do NOT import from `../ai/index`:** That creates a circular dependency at runtime. Instantiate a separate Anthropic client (same pattern as `src/modules/ai/index.ts` lines 15–17):
```typescript
// src/modules/ai/index.ts lines 15–17 — copy this pattern
const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});
// In detect.ts, name it haikuClient to distinguish:
const HAIKU_MODEL = 'claude-haiku-3-5';
const haikuClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
```

**Core classifier pattern** — pure functions, early return on confidence threshold (keywords.ts lines 67–152 shows the same addTokens → candidates → dedup → return shape; adapt to confidence waterfall):
```typescript
// keywords.ts lines 79–88 — addTokens pattern (pure function, no side effects):
const addTokens = (text: string, weight: number, minLen = 3) => {
  const tokens = text.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
  for (const t of tokens) {
    if (t.length < minLen || STOPWORDS.has(t)) continue;
    freq.set(t, (freq.get(t) ?? 0) + weight);
  }
};
```

**Schema.org type normalization** (required, per RESEARCH.md Pitfall 3 — use this exact regex):
```typescript
function normalizeSchemaType(raw: string): string {
  return raw.replace(/^https?:\/\/schema\.org\//, '');
}
// Usage:
const normalized = page.structuredDataTypes.map(normalizeSchemaType);
```

**Error handling** — none needed for sync signal tiers; Claude Haiku fallback follows `src/modules/ai/index.ts` lines 145–153:
```typescript
// src/modules/ai/index.ts lines 145–153
} catch (err) {
  if (err instanceof Error && err.name === 'TimeoutError') {
    throw new AiOutputError('AI analysis timed out.', 'TIMEOUT');
  }
  throw new AiOutputError(
    err instanceof Error ? err.message : 'Unknown AI error',
    'AI_ERROR',
  );
}
```
For the Haiku fallback in detect.ts, swallow the error and return `unknown` industry rather than propagating — detection failure must not crash the analysis pipeline.

---

### `src/modules/vertical/entities.ts` (service, transform)

**Analog:** `src/modules/analyzer/keywords.ts`

**Imports pattern:**
```typescript
import type { SanitizedPage } from '../scraper/types';
import type { Industry, VerticalEntities, RealEstateEntities, HospitalityEntities, LocalServiceEntities, EcommerceEntities } from './types';
```

**Core pattern** — regex extraction from sanitized text (keywords.ts lines 49–52 show the `countKeywordOccurrences` pattern for bounded regex on text):
```typescript
// keywords.ts lines 49–52
export function countKeywordOccurrences(text: string, keyword: string): number {
  if (!keyword) return 0;
  const escaped = escapeRegExp(keyword.toLowerCase());
  return (text.toLowerCase().match(new RegExp(`\\b${escaped}\\b`, 'g')) ?? []).length;
}
```

**Security rule for entity extraction** — use dictionary-based extraction, not open-ended regex (RESEARCH.md Security Domain):
```typescript
// SAFE — bounded dictionary match:
const KNOWN_CITIES = ['Warszawa', 'Kraków', 'Gdańsk', 'Wrocław', 'Poznań', 'Łódź', 'Lublin', 'Katowice'];
const cityMatch = new RegExp(`\\b(${KNOWN_CITIES.join('|')})\\b`).exec(text);

// RISKY — do NOT use open-ended regex that could capture injected instructions:
// const cityMatch = /(?:w|z|,)\s+([A-ZĄĘÓŁŚĆ][a-ząęółść]{2,40})/.exec(text);
```

**Dispatch pattern** — switch on industry type:
```typescript
export function extractEntities(page: SanitizedPage, industry: Industry): VerticalEntities {
  const text = `${page.title} ${page.h1} ${page.h2s.join(' ')} ${page.bodyText.slice(0, 2000)}`;
  switch (industry) {
    case 'real_estate': return extractRealEstateEntities(text, page.url);
    case 'hospitality': return extractHospitalityEntities(text, page.url);
    case 'local_service': return extractLocalServiceEntities(text, page.url);
    case 'ecommerce': return extractEcommerceEntities(text, page.structuredDataTypes);
    default: return {};
  }
}
```

---

### `src/modules/vertical/playbooks/real-estate.ts` (config, transform)

**Analog:** The `OPPORTUNITY_LABEL` constant in `src/modules/ai/index.ts` (line 171–175) shows the pattern for typed constant objects exported from a module file:
```typescript
// src/modules/ai/index.ts lines 171–175
const OPPORTUNITY_LABEL: Record<string, string> = {
  quick_win: '🟢 QUICK WIN',
  striking_distance: '🟡 STRIKING DISTANCE',
  low_ctr: '🔴 LOW CTR',
};
```

**Apply to playbook files** — export a single typed constant:
```typescript
// src/modules/vertical/playbooks/real-estate.ts
import type { IndustryPlaybook } from '../types';

export const RealEstatePlaybook: IndustryPlaybook = {
  industry: 'real_estate',
  subtypes: ['apartment_listing', 'house_listing', 'commercial', 'land'],
  signals: {
    required: ['city', 'district', 'propertyType'],
    optional: ['rooms', 'sqm', 'floor', 'priceRange'],
  },
  keywordPatterns: [
    '{property_type} {district} {city}',
    '{property_type} {rooms} pokoje {district}',
    '{property_type} {sqm}m² {city}',
    'wynajem {property_type} {district}',
    'sprzedaż {property_type} {city}',
  ],
  localSeoRequired: true,
  contentSections: ['Location & Transport', 'Property Details', 'Neighborhood & Infrastructure', 'Price & Contact'],
  faqTemplates: [
    'Jak kupić {property_type} w {district}?',
    'Ile kosztuje {property_type} w {city}?',
    'Jaka jest cena za m² w {district}?',
    'Które dzielnice {city} są najlepsze do zamieszkania?',
  ],
};
```

The same shape applies to `hospitality.ts`, `local-service.ts`, and `ecommerce.ts` — only field values differ.

---

### `tests/unit/vertical-detect.test.ts` (test, transform)

**Analog:** `tests/unit/analyzer.test.ts`

**Imports pattern** (analyzer.test.ts lines 1–4):
```typescript
import { describe, it, expect } from 'vitest';
import { analyzePage } from '@/modules/analyzer/index';
import type { SanitizedPage } from '@/modules/scraper/types';
```

**Apply to vertical-detect.test.ts:**
```typescript
import { describe, it, expect } from 'vitest';
import { detectIndustry } from '@/modules/vertical/detect';
import type { SanitizedPage } from '@/modules/scraper/types';
```

**No `vi.mock()` needed** for signals 1–4 (pure synchronous functions). For the Claude Haiku fallback (signal 5), mock `@anthropic-ai/sdk` using the exact pattern from `tests/unit/ai.test.ts` lines 4–10:
```typescript
// tests/unit/ai.test.ts lines 4–10
vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: {
      create: vi.fn(),
    },
  })),
}));
```

**Factory function pattern** (analyzer.test.ts lines 5–41):
```typescript
function makePage(overrides: Partial<SanitizedPage> = {}): SanitizedPage {
  return {
    url: 'https://example.com',
    fetchedAt: new Date(),
    statusCode: 200,
    title: 'Best SEO Tools for Marketers',
    metaDescription: '...',
    h1: 'Top SEO Tools for Digital Marketers',
    h2s: ['Keyword Research Tools'],
    h3s: [],
    bodyText: 'seo '.repeat(80),
    wordCount: 320,
    isLikelyJsRendered: false,
    h1Count: 1,
    images: { total: 0, missingAlt: 0, emptyAlt: 0, withoutDimensions: 0, withGenericFilenames: 0 },
    canonical: 'https://example.com',
    hasViewport: true,
    langAttr: 'en',
    robotsNoindex: false,
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    ogUrl: 'https://example.com',
    ogType: '',        // ← new field added in this phase
    structuredDataTypes: [],
    publishedTime: '',
    authorName: '',
    lcpImageHasLazy: false,
    lcpImageHasFetchPriority: false,
    hasPreloadImage: false,
    internalLinks: 5,
    externalLinks: 2,
    linksWithoutAnchorText: 0,
    isWordPress: false,
    wordPressSeoPlugin: 'none' as const,
    ...overrides,
  };
}
```

**Test describe block pattern** (analyzer.test.ts lines 43–80):
```typescript
describe('detectIndustry', () => {
  it('detects real_estate from Apartment schema type', () => {
    const result = detectIndustry(makePage({ structuredDataTypes: ['Apartment'] }));
    expect(result.industry).toBe('real_estate');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects real_estate from URL slug /apartament/', () => {
    const result = detectIndustry(makePage({ url: 'https://example.com/apartament/mokotow-warszawa' }));
    expect(result.industry).toBe('real_estate');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('returns unknown for generic page with confidence < 0.6', () => {
    const result = detectIndustry(makePage());
    expect(result.confidence).toBeLessThan(0.6);
  });
});
```

---

### `tests/unit/vertical-entities.test.ts` (test, transform)

**Analog:** `tests/unit/analyzer.test.ts` — same factory + describe/it pattern.

**Additional pattern** — testing regex extraction with Polish text:
```typescript
describe('extractEntities — real_estate', () => {
  it('extracts rooms and sqm from Polish title', () => {
    const page = makePage({
      title: 'Apartament 3 pokoje, 78m², Mokotów, Warszawa — na sprzedaż',
      structuredDataTypes: ['Apartment'],
    });
    const entities = extractEntities(page, 'real_estate') as RealEstateEntities;
    expect(entities.rooms).toBe(3);
    expect(entities.sqm).toBe(78);
    expect(entities.city).toBe('Warszawa');
    expect(entities.district).toBe('Mokotów');
  });
});
```

---

### `src/modules/ai/types.ts` — modify KeywordProposalSchema (model, transform)

**Analog:** self — extend existing Zod schema (lines 14–19)

**Current schema** (lines 14–19):
```typescript
const KeywordProposalSchema = z.object({
  keyword: z.string().min(1).max(100),
  rationale: z.string().min(1),
  intent: z.enum(['informational', 'transactional', 'navigational']),
  difficulty: z.enum(['low', 'medium', 'high']),
});
```

**Extension pattern** — add `.default()` NOT `.optional()` to keep backward compatibility with existing test fixtures (RESEARCH.md Pitfall 6). This ensures `VALID_AI_OUTPUT` in `tests/unit/ai.test.ts` (which has no `source`/`confidence` fields) continues to pass:
```typescript
const KeywordProposalSchema = z.object({
  keyword: z.string().min(1).max(100),
  rationale: z.string().min(1),
  intent: z.enum(['informational', 'transactional', 'navigational']),
  difficulty: z.enum(['low', 'medium', 'high']),
  /** Data source backing this keyword. Scale: see KeywordSource in vertical/types.ts */
  source: z.enum(['gsc_direct', 'gsc_semantic', 'industry_pattern', 'inferred']).default('inferred'),
  /** Confidence score 0–100 (NOT 0–1). gsc_direct: 85–95, gsc_semantic: 70–84, industry_pattern: 55–75, inferred: 40–65 */
  confidence: z.number().min(0).max(100).default(50),
});
```

**Also add to `KeywordSource` type export** (new named export alongside `KeywordProposal`):
```typescript
export type KeywordSource = z.infer<typeof KeywordProposalSchema>['source'];
// OR import from vertical/types.ts — but avoid circular: vertical → ai → vertical
// Safest: define KeywordSource here in ai/types.ts, re-export from vertical/types.ts
export type KeywordSource = 'gsc_direct' | 'gsc_semantic' | 'industry_pattern' | 'inferred';
```

---

### `src/modules/ai/index.ts` — add `buildIndustrySection()` and extend `callClaude()` (service, request-response)

**Analog:** `buildGoogleSection()` in `src/modules/ai/index.ts` (lines 177–258)

**Function structure pattern** (buildGoogleSection lines 177–258):
```typescript
// Pattern: early return empty string when data absent
function buildGoogleSection(googleData?: GoogleAnalyticsData): string {
  if (!googleData || (!googleData.gsc && !googleData.ga4)) return '';

  const lines: string[] = ['\n## Real Google Data — use this as your primary source for keyword decisions\n'];
  // ... push lines ...
  return lines.join('\n');
}
```

**Apply to `buildIndustrySection()`** — same shape, early return, lines array, join:
```typescript
function buildIndustrySection(industryResult?: IndustryResult): string {
  if (!industryResult || industryResult.industry === 'unknown') return '';

  const lines: string[] = ['\n## Industry Context — use this to tailor recommendations\n'];
  lines.push(`Detected industry: ${formatIndustryName(industryResult.industry)}`);
  if (industryResult.subtype) lines.push(`Subtype: ${industryResult.subtype}`);
  lines.push(`Confidence: ${industryResult.confidence.toFixed(2)}`);
  // ... entity lines, playbook lines ...
  return lines.join('\n');
}
```

**Exact injection point in `buildUserMessage()`** — AFTER `</untrusted_content>`, BEFORE `${buildGoogleSection(googleData)}` (lines 420–422 of ai/index.ts):
```typescript
// CURRENT (lines 420–422):
${buildGoogleSection(googleData)}

Use the ${TOOL_NAME} tool now.

// AFTER CHANGE:
${buildIndustrySection(industryResult)}
${buildGoogleSection(googleData)}

Use the ${TOOL_NAME} tool now.
```

**`buildUserMessage()` signature change** — add `industryResult?` parameter (matches the `googleData?` optional pattern):
```typescript
// Current line 321:
function buildUserMessage(analysis: AnalysisResult, page: SanitizedPage, googleData?: GoogleAnalyticsData): string

// New:
function buildUserMessage(analysis: AnalysisResult, page: SanitizedPage, googleData?: GoogleAnalyticsData, industryResult?: IndustryResult): string
```

**`callClaude()` signature change** — add optional 4th parameter (lines 119–123):
```typescript
// Current:
export async function callClaude(
  analysis: AnalysisResult,
  page: SanitizedPage,
  googleData?: GoogleAnalyticsData,
): Promise<AiRecommendations>

// New (backward-compatible — optional parameter):
export async function callClaude(
  analysis: AnalysisResult,
  page: SanitizedPage,
  googleData?: GoogleAnalyticsData,
  industryResult?: IndustryResult,
): Promise<AiRecommendations>
```

**Import to add at top of ai/index.ts:**
```typescript
import type { IndustryResult } from '../vertical/types';
```

**Also add to `toolInputSchema` `keywordProposals.items`** — after the `difficulty` property (lines 60–64):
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
// These are NOT added to required[] — Claude may omit them (Zod defaults apply)
```

---

### `src/modules/analysis/index.ts` — wire detectIndustry() (orchestrator, request-response)

**Analog:** self — parallel to the existing `callClaude()` step pattern (lines 77–88)

**Step insertion pattern** — insert after `analyzePage()` (line 75), before `callClaude()` (line 83):
```typescript
// CURRENT lines 74–88:
// Step 3: Analyze SEO signals with real keyword from GSC (or inferred if unavailable)
const analysis = analyzePage(scraped, keyword);

// Step 4: Call Claude for AI recommendations (non-fatal on failure)
let recommendations: AiRecommendations = FAILED_RECOMMENDATIONS;
let aiStatus: 'success' | 'failed' = 'failed';
let aiError: string | undefined;

try {
  recommendations = await callClaude(analysis, scraped, googleData);
  aiStatus = 'success';
} catch (err) {
  aiError = err instanceof Error ? err.message : String(err);
  console.error('[analysis] Claude call failed:', aiError);
}

// AFTER CHANGE — insert between Step 3 and Step 4:
const analysis = analyzePage(scraped, keyword);

// Step 3a: Detect industry vertical (non-fatal — unknown industry is a valid result)
let industryResult: IndustryResult | undefined;
try {
  industryResult = await detectIndustry(scraped, analysis);
} catch (err) {
  console.error('[analysis] Industry detection failed:', err instanceof Error ? err.message : err);
}

try {
  recommendations = await callClaude(analysis, scraped, googleData, industryResult);
  aiStatus = 'success';
} catch (err) { ... }
```

**resultPayload spread pattern** (lines 92–105) — add `industryResult` using the same conditional spread pattern already used for `googleData` and `isJsRendered`:
```typescript
// Existing pattern (lines 102–104):
...(aiError ? { aiError } : {}),
...(googleData ? { googleData } : {}),
...(scraped.isLikelyJsRendered ? { isJsRendered: true } : {}),

// Add after:
...(industryResult ? { industryResult } : {}),
```

**New imports to add** (lines 1–9):
```typescript
import { detectIndustry } from '../vertical/index';
import type { IndustryResult } from '../vertical/types';
```

---

### `src/modules/analysis/types.ts` — extend FullAnalysisResult (model, transform)

**Analog:** self (lines 8–23)

**Extension pattern** — add optional field using `?:` (same as `aiError?: string` and `isJsRendered?: boolean` on lines 19–21):
```typescript
// Current FullAnalysisResult (lines 8–23):
export interface FullAnalysisResult {
  analysisId: string;
  // ... existing fields ...
  googleData?: GoogleAnalyticsData;
  isJsRendered?: boolean;
  createdAt: string;
}

// Add new import + field:
import type { IndustryResult } from '../vertical/types';

export interface FullAnalysisResult {
  // ... existing fields unchanged ...
  googleData?: GoogleAnalyticsData;
  isJsRendered?: boolean;
  industryResult?: IndustryResult;   // ← new optional field
  createdAt: string;
}
```

---

### `src/modules/scraper/types.ts` — add ogType field (model, transform)

**Analog:** self — Open Graph block (lines 32–36):
```typescript
// Existing Open Graph block (lines 32–36):
// Open Graph — full social completeness
ogTitle: string;
ogDescription: string;
ogImage: string;
ogUrl: string;
```

**Extension** — add `ogType` after `ogUrl` following the same naming convention:
```typescript
// Open Graph — full social completeness
ogTitle: string;
ogDescription: string;
ogImage: string;
ogUrl: string;
ogType: string;   // ← new: og:type (e.g. "product", "article", "website")
```

---

### `src/modules/scraper/index.ts` — extract og:type (service, file-I/O)

**Analog:** self — ogUrl extraction (line 325):
```typescript
// Line 325 (exact source line):
const ogUrl = $('meta[property="og:url"]').attr('content')?.trim() ?? '';
```

**New extraction line** — add after line 325, before `const structuredDataTypes` (line 327):
```typescript
const ogUrl = $('meta[property="og:url"]').attr('content')?.trim() ?? '';
const ogType = $('meta[property="og:type"]').attr('content')?.trim() ?? '';   // ← new

const structuredDataTypes = extractStructuredDataTypes($);
```

**Also add to return object** (lines 406–439) — after `ogUrl`:
```typescript
ogUrl,
ogType,    // ← new
structuredDataTypes,
```

---

### `src/modules/analyzer/types.ts` — add ogType to ExtractedElements (model, transform)

**Analog:** self — Open Graph block (lines 35–39):
```typescript
// Existing Open Graph block (lines 35–39):
// Open Graph
ogTitle: string;
ogDescription: string;
ogImage: string;
ogUrl: string;
```

**Extension** — add `ogType` after `ogUrl`:
```typescript
// Open Graph
ogTitle: string;
ogDescription: string;
ogImage: string;
ogUrl: string;
ogType: string;   // ← new
```

Note: `ExtractedElements` is populated from `SanitizedPage` in `src/modules/analyzer/index.ts`. That file also needs `ogType` threaded through to the `extractedElements` object — find the mapping there and add the field.

---

### `src/components/keyword-proposals.tsx` — add source badge (component, request-response)

**Analog:** self — `INTENT_CONFIG` badge pattern (lines 9–13):
```typescript
// Existing INTENT_CONFIG pattern (lines 9–13):
const INTENT_CONFIG = {
  transactional: { label: 'Transactional', color: 'text-brand-300 bg-brand-500/10 border-brand-500/20' },
  informational: { label: 'Informational', color: 'text-sky-300 bg-sky-500/10 border-sky-500/20' },
  navigational: { label: 'Navigational', color: 'text-violet-300 bg-violet-500/10 border-violet-500/20' },
} as const;
```

**New SOURCE_CONFIG map** — add after `DIFFICULTY_CONFIG` (line 15–19), using the same `as const` pattern:
```typescript
const SOURCE_CONFIG = {
  gsc_direct:       { label: 'GSC', color: 'text-brand-300 bg-brand-500/10 border-brand-500/20' },
  gsc_semantic:     { label: 'GSC~', color: 'text-sky-300 bg-sky-500/10 border-sky-500/20' },
  industry_pattern: { label: 'Industry', color: 'text-amber-300 bg-amber-500/10 border-amber-500/20' },
  inferred:         { label: 'AI', color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20' },
} as const;
```

**Badge render pattern** — mirror the existing INTENT badge at lines 39–41 (`cn()` + inline-flex span):
```typescript
// Existing badge (lines 39–41):
<span className={cn('inline-flex items-center h-[18px] px-1.5 rounded border text-[10px] font-medium', INTENT_CONFIG[p.intent].color)}>
  {INTENT_CONFIG[p.intent].label}
</span>

// New source badge — add after the intent badge, same flex row:
{p.source && SOURCE_CONFIG[p.source] && (
  <span className={cn('inline-flex items-center h-[18px] px-1.5 rounded border text-[10px] font-medium', SOURCE_CONFIG[p.source].color)}>
    {SOURCE_CONFIG[p.source].label}
    {p.confidence !== undefined && (
      <span className="ml-1 opacity-70">{p.confidence}</span>
    )}
  </span>
)}
```

---

## Shared Patterns

### Module export pattern
**Source:** `src/modules/google/index.ts` lines 1–5
**Apply to:** `src/modules/vertical/index.ts`
```typescript
// Named function exports + type-only exports
export { functionName } from './subfile';
export type { TypeName } from './types';
```

### Optional parameter backward compatibility
**Source:** `src/modules/ai/index.ts` line 122 (`googleData?: GoogleAnalyticsData`)
**Apply to:** Every new optional parameter in this phase (`industryResult?`, `ogType?`)
All new fields use `?:` — callers without the new parameter continue to work.

### Conditional spread in payload objects
**Source:** `src/modules/analysis/index.ts` lines 102–104
**Apply to:** `industryResult` field in `resultPayload`
```typescript
...(googleData ? { googleData } : {}),
...(scraped.isLikelyJsRendered ? { isJsRendered: true } : {}),
// Follow this exact pattern:
...(industryResult ? { industryResult } : {}),
```

### Section builder function
**Source:** `src/modules/ai/index.ts` lines 177–180 (`buildGoogleSection`)
**Apply to:** `buildIndustrySection()`
```typescript
function buildXxxSection(data?: DataType): string {
  if (!data) return '';
  const lines: string[] = ['\n## Section Header\n'];
  // ... push lines ...
  return lines.join('\n');
}
```

### Zod `.default()` for non-breaking schema extension
**Source:** `src/modules/ai/types.ts` line 28 (`.default([])` on `keywordProposals`)
**Apply to:** New `source` and `confidence` fields in `KeywordProposalSchema`
```typescript
// Line 28 — existing pattern:
keywordProposals: z.array(KeywordProposalSchema).min(1).max(7).default([]),
// Apply same .default() pattern to new fields:
source: z.enum([...]).default('inferred'),
confidence: z.number().min(0).max(100).default(50),
```

### Vitest factory function pattern
**Source:** `tests/unit/analyzer.test.ts` lines 5–41
**Apply to:** `tests/unit/vertical-detect.test.ts`, `tests/unit/vertical-entities.test.ts`
Define `makePage(overrides)` inline in each test file — do NOT create a shared fixtures file (project convention: each test file is self-contained).

### Non-fatal async step with console.error
**Source:** `src/modules/analysis/index.ts` lines 82–88
**Apply to:** `detectIndustry()` call in `runAnalysis()` — wrap in try/catch, log error, continue with `undefined`
```typescript
try {
  recommendations = await callClaude(analysis, scraped, googleData);
  aiStatus = 'success';
} catch (err) {
  aiError = err instanceof Error ? err.message : String(err);
  console.error('[analysis] Claude call failed:', aiError);
}
```

---

## No Analog Found

All files have clear analogs. No files require falling back to RESEARCH.md patterns as primary guidance.

---

## Critical Security Rules (Apply Everywhere)

**Source:** `CLAUDE.md` and RESEARCH.md Security Domain

1. Industry context (trusted, internally-computed) goes AFTER `</untrusted_content>` in `buildUserMessage()` — NEVER inside the tag.
2. Entity extraction regexes MUST be dictionary-bounded — no open-ended `[A-ZĄĘÓŁŚĆ]{2,40}` patterns.
3. The Haiku fallback in `detect.ts` MUST use its own `Anthropic` client — NEVER import `callClaude` from `../ai/index` (circular dependency).
4. `structuredDataTypes` from scraper stores verbatim `@type` values — normalize with `.replace(/^https?:\/\/schema\.org\//, '')` before matching.
5. `IndustryResult.confidence` is 0–1 scale. `KeywordProposal.confidence` is 0–100 scale. These must NEVER be compared directly.

---

## Metadata

**Analog search scope:** `src/modules/`, `src/components/`, `tests/unit/`
**Files read:** 14 source files
**Pattern extraction date:** 2026-05-30
