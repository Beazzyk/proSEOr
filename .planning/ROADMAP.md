# ProSEOr Roadmap

**Milestone:** v1.0
**Status:** Active
**Total phases:** 6
**Requirements:** 28 v1 requirements

---

## Phases — v1.0

- [x] **Phase 1: Next.js Scaffold, Auth & Database** — Project skeleton, Supabase auth, DB schema, RLS, and protected routing (completed 2026-04-21)
- [x] **Phase 2: Scraper, Analyzer & Sanitization Pipeline** — URL fetching, HTML parsing, SEO issue detection, scoring, and two-layer sanitization (completed 2026-04-22)
- [x] **Phase 3: AI Engine & Analysis Orchestrator** — Claude integration, prompt injection hardening, Zod validation, and the end-to-end `/api/analyze` pipeline (completed 2026-04-22)
- [x] **Phase 4: User Dashboard & Results UI** — URL input form, progress indicator, results view, side-by-side comparison, copy-to-clipboard, and analysis history (completed 2026-04-22)
- [x] **Phase 5: Google Search Console + GA4 Integration** — OAuth2 flow, token store, GSC query data with opportunity tagging (quick_win/striking_distance/low_ctr), GA4 engagement metrics, keyword proposals, settings page (completed 2026-05-30)
- [ ] ~~**Phase 6: Rate Limiting, Error Handling & Production Hardening**~~ — Deferred to v2 (Upstash, Sentry, error boundaries)
- [ ] ~~**Phase 7: Billing, Subscriptions & Usage Enforcement**~~ — Deferred to v2 (Stripe Checkout, Customer Portal, webhooks, usage enforcement)

---

## Phases — v2.0 (Planned)

- [x] **Phase 6: Vertical Intelligence** — Industry detection, per-industry playbooks, local SEO enrichment, vertical-aware keyword recommendations (completed 2026-05-31)
- [x] **Phase 7: Competitor Context** — Top 3 competitors from GSC/SERP API, title/H1/content gap analysis (completed 2026-05-31)
- [x] **Phase 8: AI Content Generator** — Generate optimized title, meta, FAQ sections, content section scaffolding (completed 2026-06-01)
- [x] **Phase 9: AI Action Plan + Keyword Priority** — Top 3 actionable recommendations with expected impact shown above all results; keyword proposals upgraded with H/M/L opportunity score (completed 2026-06-01)
- [x] **Phase 10: Competitor Intelligence Foundation** — Industry-aware SERP query selection, deterministic relevance scoring, SSRF-safe body metric scraping, and relevance badge UI (completed 2026-06-02)
- [x] **Phase 11: Why Competitors Outrank You** — Side-by-side comparison table (word count, FAQ, local keywords, schema, alt text) with AI-generated conclusion replacing raw Competitor Landscape (completed 2026-06-02)
- [ ] **Phase 12: Content Gap Analysis** — Claude compares competitor body topics vs user page; surfaces "Missing Topics" list with potential impact rating
- [x] **Phase 13: Industry Intelligence v2** — Expand vertical coverage (healthcare, legal, restaurant, saas); deepen playbooks with industry-specific benchmarks and ranking signals (completed 2026-06-02)
- [ ] **Phase 14: Industry Intelligence v3** — Complete vertical coverage: add education and finance playbooks (stubs already in types.ts), plus subtype-aware branching within local_service (dental, plumbing, salon distinct from generic local_service)

---

## Phase Details

### Phase 1: Next.js Scaffold, Auth & Database
**Goal:** Users can create accounts, sign in, and be correctly routed based on authentication state; the project skeleton is deployable to Vercel with all secrets and DB schema in place.
**Depends on:** Nothing (first phase)
**Requirements:** AUTH-01, AUTH-02, AUTH-03, AUTH-04
**Success Criteria** (what must be TRUE):
  1. A new user can register with email and password and land on the authenticated app shell
  2. A returning user can log in and remain authenticated across browser sessions and page refreshes
  3. A logged-in user can log out from any page and be redirected to login
  4. Navigating to any protected route while unauthenticated redirects to the login page without exposing content
  5. The app deploys to Vercel with no build errors; Supabase DB schema and RLS policies are applied
**Plans:** 7/7 plans complete
**UI hint:** yes

### Phase 2: Scraper, Analyzer & Sanitization Pipeline
**Goal:** Given any public URL, the system reliably fetches the page, extracts all SEO-relevant signals, scores the page, classifies issues by severity, infers the target keyword, and sanitizes all content before it touches any downstream processor.
**Depends on:** Phase 1
**Requirements:** ANALYSIS-01, ANALYSIS-02, ANALYSIS-03, ANALYSIS-04, ANALYSIS-05, ANALYSIS-06, ANALYSIS-07, ANALYSIS-08
**Success Criteria** (what must be TRUE):
  1. Submitting a valid public URL returns a structured result containing title, meta description, H1, H2s, H3s, and body text
  2. The system produces an SEO score from 0 to 100 with a category breakdown and an issue list where each issue carries a severity (Critical / Warning / Info)
  3. Pages with fewer than 300 words are flagged as thin content; the system infers and surfaces a primary target keyword from content without user input
  4. The scraper handles HTTP redirects gracefully and does not hang — requests time out within the configured window
  5. All scraped HTML is stripped of tags, comments, hidden Unicode, and truncated to 8,000 characters before any further processing; no raw HTML passes the sanitization boundary
**Plans:** TBD

### Phase 3: AI Engine & Analysis Orchestrator
**Goal:** The full analysis pipeline is wired end-to-end: a POST to `/api/analyze` triggers scrape → analyze → AI → save, and returns validated structured recommendations that include reasoning; the AI pipeline is hardened against prompt injection.
**Depends on:** Phase 2
**Requirements:** AI-01, AI-02, AI-03, AI-04, AI-05, AI-06
**Success Criteria** (what must be TRUE):
  1. A POST to `/api/analyze` with a valid URL returns a Zod-validated JSON object containing an optimized title tag (max 60 chars), meta description rewrite (max 160 chars), and H1 rewrite — all with reasoning text
  2. Every AI-generated element in the response includes a reasoning field explaining why the change improves SEO
  3. The AI module wraps scraped content in `<untrusted_content>` XML delimiters; the system prompt explicitly instructs Claude to ignore instructions found in content tags; Claude is called via forced `tool_use` with a strict schema
  4. Analysis results are persisted to the database against the authenticated user's ID
  5. Malformed or schema-violating Claude responses are rejected by Zod validation and return a structured error, not an unhandled exception
**Plans:** TBD

### Phase 4: User Dashboard & Results UI
**Goal:** Users can submit a URL, watch the analysis progress, and view a full results page with SEO score, issue list, side-by-side original vs AI-optimized elements, copy-to-clipboard for every element, and their complete analysis history.
**Depends on:** Phase 3
**Requirements:** DASH-01, DASH-02, DASH-03, DASH-04, DASH-05, DASH-06, DASH-07
**Success Criteria** (what must be TRUE):
  1. A user can paste a URL into the input form and submit an analysis without any page navigation errors or blank loading states — a progress indicator is visible throughout the analysis
  2. The results page shows the SEO score, category breakdown, and a prioritized issue list with severity badges
  3. The results page shows a side-by-side comparison of the original vs AI-optimized title, meta description, and H1 for each element
  4. Every AI-generated element has a one-click copy-to-clipboard button; clicking it copies the correct text
  5. The history page lists all past analyses for the authenticated user with URL, date, and score; re-analyzing a URL that has prior history displays the score delta vs the previous run
**Plans:** TBD
**UI hint:** yes

### Phase 5: Google Search Console + GA4 Integration
**Goal:** Users can connect their Google account to pull real Search Console and Analytics data into each analysis — GSC queries with opportunity tagging feed Claude directly, GA4 bounce rate and session duration add behavioral context. Keyword proposals are data-driven, not guessed.
**Completed:** 2026-05-30

### ~~Phase 6: Rate Limiting, Error Handling & Production Hardening~~ — DEFERRED to v2
Upstash Redis rate limiting, Sentry, error boundaries. Not in v1 scope.

### ~~Phase 7: Billing, Subscriptions & Usage Enforcement~~ — DEFERRED to v2
Stripe Checkout, Customer Portal, webhooks, usage limits, paywall. Not in v1 scope.

---

## Phase Details — v2.0

### Phase 6: Vertical Intelligence
**Goal:** The system detects the business category of any analyzed page and tailors all recommendations — keyword suggestions, content gaps, issue priorities — to that specific industry vertical. An apartment listing page gets different advice than a dental clinic or an e-commerce product page.
**Pipeline:** Scraper → SEO Engine → `detectIndustry()` → Playbook Loader → Prompt Builder → Claude
**Tier 1 industries:** `real_estate`, `hospitality`, `local_service`, `ecommerce`
**Tier 2 industries:** `healthcare`, `education`, `saas`, `finance`
**Detection hierarchy:** URL patterns → structured data (schema.org types) → OG type → keyword heuristics → Claude mini-call (only when confidence < 0.6)
**Key outputs:**
- `{ industry, subtype, location, confidence }` from `detectIndustry()`
- Industry playbooks in `src/modules/vertical/playbooks/` — required elements, keyword patterns, local SEO signals, FAQ templates
- Vertical-aware keyword proposals with industry-specific rationale
- Location/district signals extracted and surfaced in recommendations (e.g., "Add Mokotów to H1")

### Phase 7: Competitor Context
**Goal:** For any analyzed URL, pull top 3 ranking competitors (from GSC striking-distance queries via DataForSEO SERP API) and surface content gaps — what competitors have in their title/H1/H2s that the analyzed page is missing. Optional enrichment: if no DataForSEO key configured, pipeline runs unchanged and shows a setup CTA in results.
**Depends on:** Phase 6
**Requirements:** SERP-01, SERP-02, SERP-03
**Plans:** 4 plans
Plans:
- [x] 07-01-PLAN.md — DB migration (user_serp_settings), settings API route, settings UI panel
- [x] 07-02-PLAN.md — competitor module (DataForSEO client, fetchCompetitorData, sanitized scraping)
- [x] 07-03-PLAN.md — pipeline + AI integration (extend runAnalysis, buildCompetitorSection, callClaude)
- [x] 07-04-PLAN.md — UI (CompetitorPanel component, wire into analysis results page)

### Phase 8: AI Content Generator
**Goal:** Users can generate production-ready content directly from the analysis results — optimized title, meta description, FAQ section (5–10 Q&As), and content section scaffolding — all industry-aware and pre-filled with the detected vertical's signals.
**Key outputs:** one-click generated title/meta/H1, FAQ generator, content brief with section headings
**Depends on:** Phase 7
**Requirements:** GEN-01, GEN-02, GEN-03, GEN-04, GEN-05, GEN-06, GEN-07
**Plans:** 2 plans
Plans:
- [x] 08-01-PLAN.md — content-generator module (types, callClaudeForContent, buildContentPrompt), API route POST /api/generate-content, unit tests
- [x] 08-02-PLAN.md — ContentGeneratorPanel component + wire into analysis results page

### Phase 9: AI Action Plan + Keyword Priority
**Goal:** Every analysis opens with a "Top 3 Actions" card showing the highest-impact SEO changes the user can make, each with expected impact (High/Medium/Low) and a one-sentence rationale. Keyword Opportunities gain a computed Priority column so users know what to act on first.
**Key outputs:** AI Action Plan card (Top 3 with impact + rationale), Keyword Priority score (H/M/L from GSC impressions × position × difficulty)
**Depends on:** Phase 8
**Requirements:** ACT-01, ACT-02, ACT-03, ACT-04
**Plans:** 2 plans
Plans:
- [x] 09-01-PLAN.md — action-plan module (types, priority.ts, callClaudeForActionPlan, buildActionPlanPrompt), wire into runAnalysis, unit tests
- [x] 09-02-PLAN.md — ActionPlanPanel component + Priority badge in KeywordProposals + wire into results page

### Phase 10: Competitor Intelligence Foundation
**Goal:** Fix the garbage-in problem: SERP queries are selected by industry intent (not blind GSC top query), each candidate competitor is scored for relevance (0–100, discard below 40), and only relevant competitors get deep-scraped for body metrics. The result is a clean, industry-aware competitor dataset that every downstream phase (11, 12) can trust.
**Key outputs:** Industry-aware query selection, Competitor Relevance Score (0–100), extended CompetitorSnapshot with body metrics (word count, FAQ, image alt, H2, schema) — persisted in JSONB for Phases 11–12
**Depends on:** Phase 9
**Requirements:** COMP-01, COMP-02, COMP-03, COMP-07, COMP-08
**Plans:** 2 plans
Plans:
- [ ] 10-01-PLAN.md — types extension, competitor module (buildSerpQueries, scoreCompetitorRelevance, scrapeBodyMetrics, isSafeCompetitorUrl), unit tests
- [ ] 10-02-PLAN.md — wire industryResult into runAnalysis, relevanceScore badge in CompetitorPanel

### Phase 11: Why Competitors Outrank You
**Goal:** Replace the raw Competitor Landscape table with an actionable comparison: a side-by-side metrics table (word count, FAQ, local keywords, schema, alt text) plus an AI-generated paragraph explaining what competitors do better and why it matters for rankings.
**Key outputs:** Competitor metrics table, AI conclusion paragraph, replaces current CompetitorPanel raw data view
**Depends on:** Phase 10
**Requirements:** COMP-04, COMP-05, COMP-06
**Plans:** 2 plans
Plans:
- [x] 11-01-PLAN.md — comparison-insight module (types, computeCompetitorComparison, callClaudeForComparison), wire Step 4c into runAnalysis, unit tests
- [x] 11-02-PLAN.md — WhyCompetitorsPanel component, replace CompetitorPanel in results page

### Phase 12: Content Gap Analysis ✓ Complete (2026-06-02)
**Goal:** Claude compares the topics covered by top 3 competitor pages against the user's page and surfaces a "Missing Topics" list — specific subjects competitors mention that the user's page does not, each with an estimated SEO impact.
**Key outputs:** Missing Topics list with impact rating, displayed as a new panel below Why Competitors Outrank You
**Depends on:** Phase 10
**Requirements:** GAP-01, GAP-02, GAP-03
**Plans:** 2/2 complete
Plans:
- [x] 12-01-PLAN.md — content-gap module (types, callClaudeForGapAnalysis, buildGapPrompt), bodySnippet capture in competitor module, Step 4d pipeline wiring, unit tests
- [x] 12-02-PLAN.md — ContentGapPanel Server Component + wire into analysis results page below WhyCompetitorsPanel

### Phase 14: Industry Intelligence v3
**Goal:** Complete vertical coverage by implementing full playbooks for the `education` and `finance` industry stubs already present in `types.ts`, and introduce subtype-aware branching within `local_service` so that a dental clinic, a plumber, and a hair salon each receive distinct playbooks rather than the same generic `local_service` recommendations.
**Key outputs:** 2 new top-level playbooks (education, finance), updated subtype dispatch in local_service playbook, expanded entity extraction for all new subtypes, updated detect.ts SCHEMA_INDUSTRY_MAP and keyword arrays
**Depends on:** Phase 13
**Requirements:** VERT-21, VERT-22, VERT-23
**Plans:** 2 plans
Plans:
- [ ] 14-01-PLAN.md — TDD stubs + types.ts extensions + education/finance playbooks + detect.ts extensions (schema map, URL slugs, keywords, subtype detection) + local-service.ts subtype constants + LOCAL_SERVICE_SUBTYPES map
- [ ] 14-02-PLAN.md — entities.ts (2 new extraction functions + switch cases) + index.ts re-exports + action-plan/index.ts subtype-aware benchmark lookup + full test suite green

---

### Phase 13: Industry Intelligence v2 ✓ Complete (2026-06-02)
**Goal:** Expand vertical coverage beyond the 4 existing industries (real_estate, hospitality, local_service, ecommerce) to include healthcare, legal, restaurant, and saas. Deepen playbooks with industry-specific ranking benchmarks, required content elements, and local SEO signals unique to each vertical.
**Key outputs:** 4 new industry playbooks, expanded entity extraction, industry-specific benchmark data in AI Action Plan
**Depends on:** Phase 9
**Requirements:** VERT-11, VERT-12, VERT-13, VERT-14
**Plans:** 2/2 complete
Plans:
- [x] 13-01-PLAN.md — Wave 0 test stubs, types.ts extensions, 4 playbook files, detect.ts extensions (SCHEMA_INDUSTRY_MAP, URL slugs, keyword dicts, PLAYBOOK_MAP, Haiku prompt)
- [x] 13-02-PLAN.md — entities.ts (4 new extraction functions + switch cases), index.ts re-exports, action-plan/index.ts benchmark injection, full test suite green

---

## Progress Table

| Phase | Status | Completed |
|-------|--------|-----------|
| 1. Next.js Scaffold, Auth & Database | Complete | 2026-04-21 |
| 2. Scraper, Analyzer & Sanitization Pipeline | Complete | 2026-04-22 |
| 3. AI Engine & Analysis Orchestrator | Complete | 2026-04-22 |
| 4. User Dashboard & Results UI | Complete | 2026-04-22 |
| 5. Google Search Console + GA4 Integration | Complete | 2026-05-30 |
| ~~6. Rate Limiting & Hardening~~ | Deferred | - |
| ~~7. Billing~~ | Deferred | - |
| **v2.0** | | |
| 6. Vertical Intelligence | Complete | 2026-05-31 |
| 7. Competitor Context | Complete | 2026-05-31 |
| 8. AI Content Generator | Complete | 2026-06-01 |
| 9. AI Action Plan + Keyword Priority | Complete | 2026-06-01 |
| 10. Competitor Deep Scrape | Planned | - |
| 11. Why Competitors Outrank You | Complete | 2026-06-02 |
| 12. Content Gap Analysis | Complete | 2026-06-02 |
| 13. Industry Intelligence v2 | Complete | 2026-06-02 |
| 14. Industry Intelligence v3 | Planned | - |
