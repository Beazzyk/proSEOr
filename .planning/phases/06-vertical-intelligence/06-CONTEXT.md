# Phase 6: Vertical Intelligence — Context

**Gathered:** 2026-05-30
**Status:** Ready for planning
**Source:** Direct conversation — user-defined specification

<domain>
## Phase Boundary

This phase adds industry/business-category awareness to the SEO analysis pipeline. Currently Claude analyzes "a web page" generically. After this phase, Claude analyzes "an apartment listing in Warsaw, district Mokotów" — with industry-specific keyword patterns, entity extraction, and playbook-driven prompt enrichment.

The phase does NOT change the external API contract (POST /api/analyze stays the same). It enriches the internal pipeline between SEO Engine and Claude call.

**Pipeline change:**
```
Before: URL → Scraper → SEO Engine → GSC+GA4 → Claude
After:  URL → Scraper → SEO Engine → detectIndustry() → EntityExtractor → PlaybookLoader → PromptBuilder → Claude
```

</domain>

<decisions>
## Implementation Decisions

### Industry Classifier — detectIndustry()

**LOCKED:** Hierarchical detection, cheapest signal first. Never call Claude unless confidence < 0.6.

Detection priority:
1. `structuredDataTypes` from ExtractedElements (schema.org — already extracted by scraper) → confidence 0.95
   - `LocalBusiness`, `Apartment`, `Hotel`, `Restaurant`, `Product`, `MedicalBusiness`, `LegalService`
2. URL slug patterns → confidence 0.90
   - `/apartament/`, `/mieszkanie/`, `/hotel/`, `/restauracja/`, `/sklep/`, `/produkt/`
3. OG type (`og:type`) → confidence 0.80
4. H1/H2/title keyword heuristics (industry-specific word dictionaries) → confidence 0.60–0.85
5. Claude Haiku mini-call (classify this page in one word) → only when total confidence < 0.60

**Output:**
```typescript
interface IndustryResult {
  industry: Industry;         // 'real_estate' | 'hospitality' | 'local_service' | 'ecommerce' | ...
  subtype?: string;           // 'apartment_listing' | 'house_listing' | 'hotel' | 'restaurant' | ...
  confidence: number;         // 0–1
  detectedEntities: VerticalEntities;
  location?: { city?: string; district?: string; country?: string };
}
```

### Tier 1 Industries (v2.0 scope — must implement all four)

**LOCKED:**
- `real_estate` — apartments, houses, commercial property
- `hospitality` — hotels, resorts, vacation rentals
- `local_service` — plumbers, dentists, lawyers, salons
- `ecommerce` — product pages, category pages

### Tier 2 Industries (future — implement stubs, do not build playbooks yet)

**LOCKED:** `healthcare`, `education`, `saas`, `finance` — type definitions only, no playbooks in this phase.

### Industry Playbooks — TypeScript objects, NOT markdown files

**LOCKED:** Playbooks are TypeScript files in `src/modules/vertical/playbooks/`. NOT markdown. Reason: type-safe, serializable into prompts, testable.

```typescript
interface IndustryPlaybook {
  industry: Industry;
  subtypes: string[];
  signals: {
    required: string[];   // entities that MUST be present on the page
    optional: string[];   // entities to look for if present
  };
  keywordPatterns: string[];  // template strings: '{property_type} {district} {city}'
  localSeoRequired: boolean;
  contentSections: string[];  // sections this page type should have
  faqTemplates: string[];     // typical FAQ questions for this vertical
}
```

**Playbook files:**
- `src/modules/vertical/playbooks/real-estate.ts`
- `src/modules/vertical/playbooks/hospitality.ts`
- `src/modules/vertical/playbooks/local-service.ts`
- `src/modules/vertical/playbooks/ecommerce.ts`

### Entity Extraction per Vertical

**LOCKED:** Extract structured entities from ALREADY-scraped content. Zero additional HTTP requests.

Sources: `page.title`, `page.h1`, `page.h2s`, `page.bodyText`, `page.structuredDataTypes`, `analysis.extractedElements`

Real estate entities: `{ city, district, propertyType, rooms, sqm, floor, priceRange }`
Hospitality entities: `{ city, location, starRating, amenities, nearbyAttractions }`
Local service entities: `{ serviceType, city, district, specializations }`
Ecommerce entities: `{ productName, category, brand, price, sku }`

**Output stored in IndustryResult.detectedEntities**

### Keyword Confidence Scoring

**LOCKED:** Add `source` and `confidence` fields to `KeywordProposal` in `src/modules/ai/types.ts`.

```typescript
// Current:
{ keyword, rationale, intent, difficulty }

// After this phase:
{ keyword, rationale, intent, difficulty, source: KeywordSource, confidence: number }

type KeywordSource = 'gsc_direct' | 'gsc_semantic' | 'industry_pattern' | 'inferred';
```

Confidence values:
- `gsc_direct` (keyword appears in GSC queries): 85–95
- `gsc_semantic` (semantically close to GSC query): 70–84
- `industry_pattern` (matches playbook keyword pattern): 55–75
- `inferred` (Claude semantic inference only): 40–65

**UI:** `KeywordProposals` component must show the source badge so users know which proposals are data-backed vs AI-inferred.

### Prompt Builder Enrichment

**LOCKED:** `buildUserMessage()` in `src/modules/ai/index.ts` gains a new section injected between the technical analysis and the Google data section:

```
## Industry Context — use this to tailor recommendations

Detected industry: Real Estate
Subtype: Apartment Listing
Confidence: 0.94

Detected entities:
- City: Warsaw
- District: Mokotów
- Property type: Apartment
- Rooms: 3
- Size: 78m²

Industry focus areas (from playbook):
- District-specific keywords are critical for local SEO
- Room count and square meters in title and H1 improve CTR
- Content should include: Location & Transport, Property Details, Neighborhood & Infrastructure
- Typical user questions: How to buy an apartment in Mokotów? What is the price per m² in Warsaw?

Keyword pattern templates for this vertical:
- {property_type} {district} {city}
- {property_type} {rooms} pokoje {district}
- {property_type} {sqm}m² {city}
```

### Module Structure

**LOCKED:**
```
src/modules/vertical/
├── index.ts              — exports: detectIndustry, loadPlaybook, extractEntities
├── types.ts              — Industry, IndustryResult, IndustryPlaybook, VerticalEntities, KeywordSource
├── detect.ts             — detectIndustry() with hierarchical confidence
├── entities.ts           — extractEntities(page, industry) per-vertical extraction
├── playbooks/
│   ├── real-estate.ts
│   ├── hospitality.ts
│   ├── local-service.ts
│   └── ecommerce.ts
```

Integration points:
- `src/modules/analysis/index.ts` — call `detectIndustry()` after `analyzePage()`, pass result to `callClaude()`
- `src/modules/ai/index.ts` — extend `callClaude()` signature to accept `IndustryResult?`, add prompt section
- `src/modules/ai/types.ts` — add `source` + `confidence` to `KeywordProposal`
- `src/components/keyword-proposals.tsx` — show source badge

### Claude's Discretion

- Exact keyword heuristic dictionaries (word lists per industry) — Claude picks reasonable Polish/English terms
- Confidence thresholds for boundary cases — Claude can adjust ±5 points from the specified values
- Number of FAQ templates per playbook — 3–6 is reasonable
- Exact entity extraction regex patterns for rooms/sqm (e.g. "3 pokoje", "78m²", "78 m2")

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing SEO engine (what we're extending)
- `src/modules/analyzer/types.ts` — ExtractedElements interface (structuredDataTypes field already available)
- `src/modules/ai/types.ts` — KeywordProposal, AiRecommendations schemas (to extend)
- `src/modules/ai/index.ts` — buildUserMessage(), buildGoogleSection() (integration point)
- `src/modules/analysis/index.ts` — runAnalysis() orchestrator (integration point)
- `src/modules/scraper/types.ts` — SanitizedPage (available fields for entity extraction)

### Security rules (non-negotiable)
- `CLAUDE.md` — prompt injection rules, ALL scraped content must stay in untrusted_content tags
- Industry context goes in SYSTEM role, never in untrusted_content

### Database
- No new tables needed — IndustryResult stored in the analyses.result JSON column alongside existing fields

</canonical_refs>

<specifics>
## Specific Examples

### Real estate example
Input page: "Apartament 3 pokoje, 78m², Mokotów, Warszawa — na sprzedaż"

Expected IndustryResult:
```json
{
  "industry": "real_estate",
  "subtype": "apartment_listing",
  "confidence": 0.94,
  "detectedEntities": {
    "city": "Warszawa",
    "district": "Mokotów",
    "propertyType": "Apartament",
    "rooms": 3,
    "sqm": 78
  },
  "location": { "city": "Warszawa", "district": "Mokotów" }
}
```

Expected keyword proposals with confidence:
```json
[
  { "keyword": "apartament mokotów warszawa", "source": "industry_pattern", "confidence": 72 },
  { "keyword": "apartament 3 pokoje mokotów", "source": "industry_pattern", "confidence": 68 },
  { "keyword": "mieszkanie mokotów sprzedaż", "source": "gsc_semantic", "confidence": 81 }
]
```

### Restaurant example
Input page: "Restauracja Włoska | Pizza i Pasta | Kraków Kazimierz"

Expected IndustryResult:
```json
{
  "industry": "local_service",
  "subtype": "restaurant",
  "confidence": 0.88,
  "detectedEntities": {
    "serviceType": "Restauracja",
    "cuisine": "Włoska",
    "city": "Kraków",
    "district": "Kazimierz"
  }
}
```

</specifics>

<deferred>
## Deferred Ideas

- Tier 2 industries (healthcare, education, saas, finance) — type stubs only, no playbooks
- SERP API integration (DataForSEO / SerpApi) for competitor keyword data — Phase 7
- AI Content Generator using vertical playbooks — Phase 8
- Multi-language playbooks (currently: Polish + English keywords in patterns)
- User-editable playbooks via UI — post-v2

</deferred>

---

*Phase: 06-vertical-intelligence*
*Context gathered: 2026-05-30 from design conversation*
