# ProSEOr Roadmap

**Milestone:** v1.0
**Status:** Planning
**Total phases:** 6
**Requirements:** 28 v1 requirements

---

## Phases

- [x] **Phase 1: Next.js Scaffold, Auth & Database** — Project skeleton, Supabase auth, DB schema, RLS, and protected routing (completed 2026-04-21)
- [ ] **Phase 2: Scraper, Analyzer & Sanitization Pipeline** — URL fetching, HTML parsing, SEO issue detection, scoring, and two-layer sanitization
- [ ] **Phase 3: AI Engine & Analysis Orchestrator** — Claude integration, prompt injection hardening, Zod validation, and the end-to-end `/api/analyze` pipeline
- [ ] **Phase 4: User Dashboard & Results UI** — URL input form, progress indicator, results view, side-by-side comparison, copy-to-clipboard, and analysis history
- [ ] ~~**Phase 5: Rate Limiting, Error Handling & Production Hardening**~~ — Deferred to v2 (Upstash, Sentry, error boundaries)
- [ ] ~~**Phase 6: Billing, Subscriptions & Usage Enforcement**~~ — Deferred to v2 (Stripe Checkout, Customer Portal, webhooks, usage enforcement)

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

### ~~Phase 5: Billing, Subscriptions & Usage Enforcement~~ — DEFERRED to v2
Stripe Checkout, Customer Portal, webhooks, usage limits, paywall. Not in v1 scope.

### ~~Phase 5: Rate Limiting, Error Handling & Production Hardening~~ — DEFERRED to v2
Upstash Redis rate limiting, Sentry, error boundaries. Not in v1 scope.

---

## Progress Table

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Next.js Scaffold, Auth & Database | 7/7 | Complete    | 2026-04-21 |
| 2. Scraper, Analyzer & Sanitization Pipeline | 0/5 | Not started | - |
| 3. AI Engine & Analysis Orchestrator | 0/4 | Not started | - |
| 4. User Dashboard & Results UI | 0/3 | Not started | - |
| ~~5. Rate Limiting & Hardening~~ | — | Deferred to v2 | - |
| ~~6. Billing~~ | — | Deferred to v2 | - |
