# Phase 10: Competitor Intelligence Foundation — Context

**Gathered:** 2026-06-01
**Status:** Ready for planning
**Source:** Design discussion with product owner (post Phase 9 UAT)

<domain>
## Phase Boundary

Phase 10 fixes the garbage-in problem at the root of competitor analysis. The existing Phase 7 competitor module blindly takes the top GSC query and runs SERP analysis — this produces wrong competitors when the primary query is ambiguous (e.g. a property named "Cień Ducha Gór" returns book-review sites as competitors, not accommodation pages).

This phase introduces three things that build on each other:

1. **Industry-aware SERP query selection** — Before running SERP, the module builds a candidate query list from the page's detected industry and location. For `hospitality`: "apartament [city]", "nocleg [city]", "apartament z kominkiem [city]". For `legal`: "adwokat [city]", "radca prawny [city]". Never takes a blind top-GSC query.

2. **Competitor Relevance Score** — Each SERP result gets scored 0–100 for industry-relevance based on URL pattern, page title, and detected content type. Scores below 40 are discarded. This prevents book-review sites, Facebook posts, and news articles from polluting the competitor set.

3. **Deep Scrape (body metrics)** — Only after filtering by relevance, scrape full body of remaining competitors and extract: word count, FAQ presence, image alt count, H2 count, schema markup presence, local keyword density. This is the dataset Phases 11 (Why Competitors Outrank You) and 12 (Content Gap) depend on.

**Why this sequence matters:** Phases 11 and 12 use competitor data as raw input for AI analysis. If the competitors are wrong (book sites, Facebook posts), the AI analysis will produce garbage. Relevance filtering must happen before deep scraping, and query selection must happen before relevance scoring. Waterfall dependency.

No new API routes needed. The competitor module is extended in-place. Extended CompetitorSnapshot is persisted in JSONB.

</domain>

<decisions>
## Implementation Decisions

### Industry-aware query selection
- LOCKED: SERP queries for competitor analysis are selected based on detected industry + extracted location, NOT the top GSC query
- Each industry has a query template list in its playbook (or fallback logic in competitor module)
- Query template format: `[accommodation_type] [city]`, `[service_type] [city]`, etc.
- Location extraction: reuse `location` field from `IndustryResult` (already extracted by Phase 6 detectIndustry)
- When industry is `unknown` or location is not extracted: fall back to `inferredKeyword` from analysis (current behavior) — do not break existing pipeline

### Industry query templates (per vertical)
- `hospitality`: ["apartament {location}", "nocleg {location}", "apartament z kominkiem {location}", "wynajem apartamentu {location}"]
- `real_estate`: ["{property_type} {location}", "mieszkanie {location}", "dom {location}"]
- `local_service`: ["{service_name} {location}", "{service_type} {location}"]
- `ecommerce`: ["{category} {location}", "{product}", "{product} kupić"]
- `unknown` / fallback: use `inferredKeyword` (current Phase 7 behavior — no regression)

### Competitor Relevance Score
- LOCKED: Each fetched competitor URL is scored 0–100 before deep scraping
- Score factors: URL pattern match (OTA/booking domains = high for hospitality), page title contains industry keywords, content type (HTML page vs PDF, social post, media article)
- Threshold: discard competitors scoring below 40
- Score is stored on CompetitorSnapshot as `relevanceScore: number`
- Non-blocking: if relevance scoring fails for a URL, treat as score 50 (neutral — keep and scrape)
- Minimum competitors: if all candidates score below 40, keep top 3 by relevance score regardless (never return 0 competitors)

### Deep scrape — what to extract
- LOCKED: word count (body text token count), FAQ presence (bool — detected by H2/H3 patterns like "FAQ", "Często zadawane", "Q:", "A:"), schema markup presence (bool — JSON-LD or microdata detected), image alt text count (non-empty alt attrs), H2 count, local keyword density (occurrences of location string in body / total words × 100)
- Scraping is non-fatal per COMP-02: if a page is unreachable or returns non-HTML, log and continue with partial data

### No new API routes
- LOCKED: All changes live in `src/modules/competitor/` and `src/modules/analysis/index.ts`
- Extended CompetitorSnapshot is persisted in existing JSONB `result` column alongside current competitor data

### Backward compatibility
- LOCKED: Old analyses (without `relevanceScore` or body metrics) must still render without crashes
- All new fields on CompetitorSnapshot are optional

### Relevance scoring approach
- DECISION: Relevance scoring uses deterministic rules (URL pattern, title keywords, content type detection), NOT a Claude call
- Rationale: A Claude call per competitor would add 3–5 latency hits per analysis. Deterministic rules (OTA domain list, title keyword match, content-type check) are fast enough and sufficiently accurate for the 40% threshold
- Edge cases (borderline scores 35–50): keep and scrape — false negatives are less harmful than false positives

### Pipeline order in runAnalysis
- Industry-aware query selection runs inside the competitor module (not in runAnalysis orchestrator)
- Relevance scoring runs inside the competitor module, before deep scraping
- Deep scraping only runs on competitors passing the relevance threshold
- runAnalysis calls competitor module the same way as today — interface does not change for the orchestrator

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing competitor module (where changes go)
- `src/modules/competitor/index.ts` — fetchCompetitorData(), DataForSEO client, scraping
- `src/modules/competitor/types.ts` — CompetitorSnapshot, CompetitorData interfaces

### Industry result (source of detected industry + location for query selection)
- `src/modules/vertical/index.ts` — detectIndustry(), IndustryResult
- `src/modules/vertical/types.ts` — IndustryResult interface: `{ industry, subtype, location, confidence }`
- `src/modules/vertical/playbooks/` — per-industry playbook files (hospitality.ts, real_estate.ts, etc.)

### Existing analysis pipeline (competitor module already plugged in here)
- `src/modules/analysis/index.ts` — runAnalysis() — competitor module call at step 3

### Existing types (CompetitorSnapshot extended here)
- `src/modules/analysis/types.ts` — FullAnalysisResult (competitorData already present)

### Project security rules (non-negotiable)
- `CLAUDE.md` — forced tool_use, Zod validation, untrusted_content rules

</canonical_refs>

<specifics>
## Specific Examples

### Industry-aware query selection (hospitality example)
```
Analyzed page: "Apartament Cień Ducha Gór, Szklarska Poręba"
Detected industry: hospitality
Extracted location: "Szklarska Poręba"

Generated SERP queries:
1. "apartament szklarska poręba"
2. "nocleg szklarska poręba"  
3. "apartament z kominkiem szklarska poręba"

→ SERP results: booking.com, nocowanie.pl, apartamentyszklarska.pl
→ NOT: lubimyczytac.pl, facebook.com/post-o-ksiazce
```

### Competitor Relevance Score (hospitality)
```
URL                                    Score   Decision
booking.com/hotel/pl/apartament...     96      ✓ Keep
nocowanie.pl/...                       92      ✓ Keep
apartamentyszklarska.pl/...            88      ✓ Keep
lubimyczytac.pl/...                    12      ✗ Discard
facebook.com/post                       3      ✗ Discard
```

### Extended CompetitorSnapshot
```typescript
interface CompetitorSnapshot {
  // Existing fields (Phase 7):
  url: string;
  title: string;
  h1: string;
  metaDescription: string;
  h2s: string[];
  
  // New fields (Phase 10):
  relevanceScore: number;       // 0–100
  wordCount?: number;           // body text word count
  hasFaq?: boolean;             // FAQ section detected
  schemaMarkupPresent?: boolean;
  imageAltCount?: number;
  h2Count?: number;
  localKeywordDensity?: number; // 0.0–100.0 percentage
}
```

</specifics>

<deferred>
## Deferred

- Claude-based relevance scoring (too slow per-competitor, deterministic rules are sufficient)
- Rendering relevance scores in the UI (saved for Phase 11 UI update)
- More than 3 competitor candidates (existing Phase 7 limit stays)
- robots.txt check before scraping (deferred to later phase per project-rules)

</deferred>

---

*Phase: 10-competitor-intelligence-foundation*
*Context gathered: 2026-06-01 from post-Phase-9-UAT product design discussion*
