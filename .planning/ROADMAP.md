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

- [ ] **Phase 6: Vertical Intelligence** — Industry detection, per-industry playbooks, local SEO enrichment, vertical-aware keyword recommendations
- [ ] **Phase 7: Competitor Context** — Top 3 competitors from GSC/SERP API, title/H1/content gap analysis
- [ ] **Phase 8: AI Content Generator** — Generate optimized title, meta, FAQ sections, content section scaffolding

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
- [ ] 08-01-PLAN.md — content-generator module (types, callClaudeForContent, buildContentPrompt), API route POST /api/generate-content, unit tests
- [ ] 08-02-PLAN.md — ContentGeneratorPanel component + wire into analysis results page

---

## Progress Table

| Phase | Status | Completed |
|-------|--------|-----------|
| 1. Next.js Scaffold, Auth & Database | Complete | 2026-04-21 |
| 2. Scraper, Analyzer & Sanitization Pipeline | Complete | 2026-04-22 |
| 3. AI Engine & Analysis Orchestrator | Complete | 2026-04-22 |
| 4. User Dashboard & Results UI | Complete | 2026-04-22 |
| 5. Google Search Console + GA4 Integration | Complete | 2026-05-30 |
| ~~6. Rate Limiting & Hardening~~ | Deferred to v2 | - |
| ~~7. Billing~~ | Deferred to v2 | - |
| **v2.0** | | |
| 6. Vertical Intelligence | Planned | - |
| 7. Competitor Context | Complete | 2026-05-31 |
| 8. AI Content Generator | Planned | - |
