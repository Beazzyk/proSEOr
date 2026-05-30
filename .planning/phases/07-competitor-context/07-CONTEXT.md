# Phase 7: Competitor Context — Context

**Gathered:** 2026-05-30
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase adds competitor intelligence to the analysis pipeline. For any analyzed URL, the system discovers the top 3 competing pages via DataForSEO SERP API, scrapes their title/H1/H2s/meta, and surfaces content gaps — what competitors have that the analyzed page is missing.

The external API contract (POST /api/analyze) stays the same. Competitor data is an optional enrichment: if DataForSEO is not configured, the pipeline runs unchanged and shows a setup CTA in the results. If configured, competitor discovery runs in parallel with the Claude call.

**Pipeline change:**
```
Before: URL → Scraper → Analyzer → detectIndustry() → Claude
After:  URL → Scraper → Analyzer → detectIndustry() → [parallel: Claude + CompetitorFetcher] → merge
```

</domain>

<decisions>
## Implementation Decisions

### D-01: Competitor Discovery — DataForSEO SERP API

**LOCKED:** Use DataForSEO SERP Organic Results API to discover competitors.
- API key stored in Supabase `user_google_settings` (or a separate `user_serp_settings` table — planner decides schema)
- Discovery is optional: if no DataForSEO key configured → skip silently, show "Connect SERP API" CTA in results
- Use GSC striking-distance queries to drive SERP lookups (already available in `FullAnalysisResult.googleData.gsc.topQueries`)
- Take top 1 striking-distance query (highest impressions, position 6–20); fall back to `inferredKeyword` if no GSC data
- Fetch top 3 organic results from DataForSEO for that query → these are the competitor URLs

### D-02: Competitor Count

**LOCKED:** Always top 3 competitors per analysis. Not configurable.

### D-03: Content to Extract per Competitor

**LOCKED:** For each competitor URL, scrape via existing `fetchAndParse()`:
- `title` — full title tag
- `metaDescription`
- `h1`
- `h2s` (up to 8, same limit as analyzed page)
- URL

No body text extraction for competitors in Phase 7. Body keyword analysis deferred to Phase 8.

### D-04: Claude Integration

**LOCKED:** Competitor snapshots injected into the Claude prompt in a new section placed after `buildIndustrySection()` and before `buildGoogleSection()`.

The prompt section format:
```
## Competitor Landscape — use to identify content gaps

Query: {query used for SERP lookup}

Competitor 1: {url}
- Title: {title}
- H1: {h1}
- H2s: {h2s joined by ' | '}
- Meta: {metaDescription}

Competitor 2: ...

Competitor 3: ...

Gap analysis task: Identify 2-4 specific gaps — elements competitors use in title/H1/H2s that the analyzed page is missing. Be specific: mention exact terms/phrases the competitors have that this page should add.
```

Security rule: competitor content goes through existing `sanitize-html` pipeline (zero allowedTags) before injection. Competitor URL and content are untrusted external data — treated same as analyzed page scrape.

### D-05: Caching

**LOCKED:** Competitor data stored inside `analyses.result` JSON column alongside `googleData` and `industryResult`. Same pattern — conditional spread: `...(competitorData ? { competitorData } : {})`.

No separate table. No TTL — competitor snapshot is tied to the analysis, not invalidated unless user re-analyzes.

### D-06: Execution Timing

**LOCKED:** Competitor fetch runs inside `runAnalysis()` as a non-fatal parallel step, similar to `fetchGoogleData()`. Pattern:
```typescript
const [scraped, googleData] = await Promise.all([fetchAndParse(url), fetchGoogleData(url, userId)]);
// ... analyzePage(), detectIndustry() ...
const [recommendations, competitorData] = await Promise.all([
  callClaude(analysis, scraped, googleData, industryResult, competitorData_placeholder),
  fetchCompetitorData(query, userId)
]);
// merge: pass competitorData to callClaude OR inject after
```
If `fetchCompetitorData` throws → log error, continue with `competitorData = undefined`. Non-fatal.

### D-07: UI Placement

**LOCKED:** New "Competitor Landscape" section on the existing analysis results page (`/dashboard/analysis/[id]`), below keyword proposals. Same card layout pattern as `google-data-panel.tsx`.

### D-08: UI Component Design

**LOCKED:** One card per competitor. Each card shows:
- Competitor URL (truncated, linked)
- Title tag
- H1
- H2s (first 4 as tags/chips)
- Meta description (truncated to 120 chars)
- Gap items: list of elements this competitor has that the analyzed page is missing (AI-identified)

Component: `src/components/competitor-panel.tsx` — follows `google-data-panel.tsx` structure.

If no DataForSEO key configured: show a setup CTA card ("Connect SERP API to see competitor analysis") with a link to `/dashboard/settings`.

### Claude's Discretion

- DataForSEO API endpoint selection (Organic Results v3 is standard)
- Exact prompt wording for the competitor gap analysis task
- Whether to create a new `user_serp_settings` table or extend `user_google_settings`
- Error handling specifics for rate limits (429) and quota exhaustion
- Exact sanitization truncation limit for competitor body text (8,000 chars, same as main scrape, or shorter)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing pipeline integration points
- `src/modules/analysis/index.ts` — `runAnalysis()` orchestrator (integration point — Step 3b after detectIndustry)
- `src/modules/analysis/types.ts` — `FullAnalysisResult` interface (add `competitorData?` field)
- `src/modules/ai/index.ts` — `buildUserMessage()` and `callClaude()` (extend with competitor section)
- `src/modules/scraper/index.ts` — `fetchAndParse()` reused for competitor scraping
- `src/modules/scraper/sanitize.ts` — sanitization pipeline applied to competitor content

### Phase 5 Google integration pattern (analog for DataForSEO integration)
- `src/modules/google/index.ts` — `fetchGscData()` pattern: token-gated, non-fatal, returns null if no config
- `src/app/api/integrations/google/` — settings API route pattern for SERP API key storage

### Phase 6 AI prompt extension pattern (analog for competitor section)
- `src/modules/ai/index.ts` lines 351–395 — `buildIndustrySection()` pattern (template string builder with early return on no data)

### Security rules
- `CLAUDE.md` — prompt injection rules; competitor content is untrusted and must be sanitized + wrapped in `<untrusted_content>` or clearly marked as external
- Note: competitor snapshot is injected AFTER `</untrusted_content>` — same rule as industryResult (trusted internal data formed from external, but already sanitized and structured)

### DataForSEO API
- DataForSEO documentation: https://dataforseo.com/apis/serp-api (planner must read before designing the API client)
- Endpoint: POST /v3/serp/google/organic/live/regular
- Response: tasks[0].result[0].items (array of organic results with url, title, description)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/modules/scraper/index.ts` — `fetchAndParse(url)` reusable for competitor page scraping
- `src/modules/scraper/sanitize.ts` — sanitization pipeline already handles external content
- `src/modules/google/index.ts` — `fetchGscData()` pattern: creates API client, fetches data, returns null on failure; direct analog for `fetchCompetitorData()`
- `src/components/google-data-panel.tsx` — card section pattern; competitor-panel.tsx should match visual style
- `src/app/api/integrations/google/settings/route.ts` — settings storage pattern for API keys

### Established Patterns
- Non-fatal optional enrichment: `try { result = await fetch...; } catch { log; result = undefined; }` (used in Google data fetch)
- Conditional spread in resultPayload: `...(competitorData ? { competitorData } : {})` (Phase 5 and 6 set this pattern)
- Prompt section builder: `function buildXSection(data?: T): string { if (!data) return ''; ... }` (buildGoogleSection, buildIndustrySection)
- Supabase settings per user: `user_google_settings` table pattern for per-user API credentials

### Integration Points
- `src/modules/analysis/index.ts` — Step 3b insertion point (after detectIndustry, in parallel with callClaude)
- `src/app/dashboard/analysis/[id]/page.tsx` — results page where new section renders
- `/dashboard/settings` — where DataForSEO API key configuration UI lives

</code_context>

<specifics>
## Specific Ideas

- DataForSEO chosen over SerpApi due to cost (~$0.002/query vs ~$0.01/query) and robustness
- "Competitor Landscape" as the section name in UI
- Gap items from Claude should be specific: not "add keywords" but "Competitor 1 uses 'apartament mokotów 3 pokoje' in H1 — your H1 doesn't mention the district"
- If GSC has no striking-distance queries, fall back to `inferredKeyword` from analyzer — always have at least one query to search
- DataForSEO response includes `title` and `description` (meta description equivalent) fields directly — no need to scrape if we just want those two; but H2s require a full page scrape

</specifics>

<deferred>
## Deferred Ideas

- Manual competitor URL input (user pastes URLs themselves) — deferred; DataForSEO auto-discovery covers the main case
- Body text/keyword gap analysis — deferred to Phase 8 (AI Content Generator)
- Separate competitors cache table with TTL — deferred; per-analysis caching is sufficient
- SerpApi/ValueSERP as alternative vendors — deferred; DataForSEO is the chosen vendor
- Competitor rank tracking over time — deferred; out of scope for Phase 7
- Backlink signal summary — mentioned in ROADMAP but deferred; requires a different API (Ahrefs, Majestic); not in Phase 7 scope
- More than 3 competitors — deferred; top 3 is sufficient signal

</deferred>

---

*Phase: 07-competitor-context*
*Context gathered: 2026-05-30*
