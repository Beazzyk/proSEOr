# Phase 2: Scraper, Analyzer & Sanitization Pipeline — Context

**Gathered:** 2026-04-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the scraping, HTML parsing, SEO analysis, and sanitization modules. This phase delivers:
- `src/modules/scraper/` — fetch URL, parse HTML with Cheerio, sanitize all content
- `src/modules/analyzer/` — extract SEO elements, score page 0–100, detect issues with severity

No AI calls yet (that's Phase 3). No UI yet (Phase 4). No billing enforcement (Phase 5).
The analyzer outputs a plain TypeScript object; the AI module in Phase 3 takes that as input.

</domain>

<decisions>
## Implementation Decisions

### Scraper
- **D-01:** Use native `fetch()` with `AbortSignal.timeout(15_000)` — no axios, no node-fetch. Follow redirects by default (up to browser default ~20). Reject non-200 responses with structured error.
- **D-02:** Only accept `Content-Type: text/html` responses. Return a structured error for PDFs, images, JSON APIs, etc.
- **D-03:** User-Agent header: `"ProSEOr/1.0 (+https://proseor.com/bot)"` — honest bot UA to avoid trivial blocks.
- **D-04:** `export const runtime = 'nodejs'` and `export const maxDuration = 60` on the analyze route handler (Phase 3). Cheerio requires Node.js runtime — NOT edge.
- **D-05:** robots.txt compliance is deferred to v2. No check in Phase 2.

### HTML Parsing (Cheerio)
- **D-06:** Extract these fields: `title`, `metaDescription` (content of `<meta name="description">`), `h1` (first only), `h2s` (array, max 10), `h3s` (array, max 10), `bodyText` (all text from `<body>`, whitespace-normalized).
- **D-07:** `bodyText` is extracted after stripping `<script>`, `<style>`, `<nav>`, `<footer>`, `<header>` — prose content only. Truncate to 8,000 characters max (hard limit for downstream sanitization + AI).
- **D-08:** Word count computed from bodyText after sanitization. Thin content threshold: < 300 words = Critical issue.

### Sanitization (prompt injection defense)
- **D-09:** ALL text fields extracted by Cheerio go through `sanitize-html` with `{ allowedTags: [], allowedAttributes: {} }` — zero HTML permitted. This strips any residual tags not caught by Cheerio.
- **D-10:** After sanitize-html, strip invisible Unicode: `/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g`.
- **D-11:** Strip HTML comments explicitly before Cheerio parses: `/<!--[\s\S]*?-->/g`.
- **D-12:** Return a `SanitizedPage` typed object — all fields are `string` (never `undefined` after sanitization; missing fields become empty string `""`).

### SEO Analyzer
- **D-13:** Score model: 0–100 built from 5 equal-weight categories (20 pts each):
  1. **Title** — presence (10), length 50–60 chars (5), keyword in title (5)
  2. **Meta Description** — presence (10), length 120–160 chars (5), keyword in desc (5)
  3. **Headings** — H1 present (10), single H1 (5), H2s present (5)
  4. **Content** — word count ≥ 300 (10), keyword in body (5), keyword density 0.5–3% (5)
  5. **Technical** — title unique from H1 (5), meta description unique from title (5), no missing critical fields (10)
- **D-14:** Issue severity rules:
  - **Critical** — missing title, missing H1, missing meta description, word count < 300
  - **Warning** — title > 60 or < 40 chars, meta desc > 160 or < 100 chars, multiple H1s, no H2s
  - **Info** — title = H1 verbatim, meta desc = first sentence of body, keyword density outside 0.5–3%
- **D-15:** Keyword inference: TF-IDF approximation — extract noun phrases from title + H1 + H2s, remove stopwords (English), pick the top-frequency non-trivial term. Store as `inferredKeyword: string`. If no meaningful term found, use empty string.
- **D-16:** Analyzer output type `AnalysisResult` exported from `src/modules/analyzer/index.ts`. Used directly by Phase 3 AI module as input.

### Module Exports
- **D-17:** `src/modules/scraper/index.ts` exports `fetchAndParse(url: string): Promise<SanitizedPage | ScraperError>`
- **D-18:** `src/modules/analyzer/index.ts` exports `analyzePage(page: SanitizedPage): AnalysisResult`
- **D-19:** Both modules are pure functions — no side effects, no DB calls, easily unit-testable.

### Testing
- **D-20:** Unit tests in `tests/unit/scraper.test.ts` and `tests/unit/analyzer.test.ts`.
- **D-21:** Scraper tests mock `fetch()` globally — test timeout, non-200, non-HTML content-type, redirect, happy path.
- **D-22:** Analyzer tests use fixture HTML strings — test each scoring category, edge cases (empty fields, exact boundary lengths).
- **D-23:** Sanitization tests verify prompt injection vectors are stripped: `<script>`, HTML entities, Unicode invisible chars, nested tag attempts.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/REQUIREMENTS.md` — ANALYSIS-01 through ANALYSIS-08 are this phase's scope
- `.planning/ROADMAP.md` — Phase 2 goal and success criteria
- `.planning/phases/01-next-js-scaffold-auth-database/01-CONTEXT.md` — established patterns
- `project-rules.md` — security rules, module structure, coding standards
- `src/modules/auth/index.ts` — requireAuth pattern to follow for module export style
- `supabase/migrations/20260421000000_initial_schema.sql` — analyses table schema

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/modules/auth/index.ts` — pattern for module exports (pure functions, typed returns)
- `src/lib/supabase/server.ts` — async createClient pattern (not needed in Phase 2 but reference for Phase 3)
- `tsconfig.json` — `noUncheckedIndexedAccess: true` is active; all array accesses must be null-guarded

### Established Patterns
- Module pattern: `src/modules/<name>/index.ts` with named exports, no default exports
- TypeScript: strict mode + noUncheckedIndexedAccess — every array access needs `?? ""` or index check
- No `any` types — define explicit interfaces for all data shapes
- Tests in `tests/unit/` with Vitest, mocking at module boundary

### Integration Points
- Phase 3 imports `fetchAndParse` and `analyzePage` from these modules
- Phase 3 saves results to `analyses` table (already created in Phase 1 migration)
- Phase 4 displays `AnalysisResult` fields in the UI

</code_context>

<specifics>
## Specific Ideas

- `SanitizedPage` interface should include `fetchedAt: Date` and `url: string` for traceability
- `AnalysisResult` interface should include `score: number`, `categoryScores: Record<string, number>`, `issues: Issue[]`, `inferredKeyword: string`, `extractedElements: ExtractedElements`
- `Issue` type: `{ id: string; severity: 'Critical' | 'Warning' | 'Info'; message: string; field: string }`
- Keep analyzer deterministic — same input always produces same output (no randomness)

</specifics>

<deferred>
## Deferred Ideas

- robots.txt compliance check — deferred to v2 per roadmap decision
- JS-rendered page fallback (Puppeteer/Playwright/Browserless) — deferred to v2
- Open Graph / canonical / schema.org extraction — deferred to v2 (EXTANALYSIS-02)
- Multi-language stopword lists — v1 English only
- Concurrent URL fetch for bulk analysis — v2 feature

</deferred>

---

*Phase: 02-scraper-analyzer-sanitization-pipeline*
*Context gathered: 2026-04-21*
