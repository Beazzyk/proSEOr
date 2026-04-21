# ProSEOr — v1 Requirements

**Version:** 1.0
**Last updated:** 2026-04-21
**Status:** Active

---

## v1 Requirements

### Authentication (AUTH)

- [x] **AUTH-01**: User can create an account with email and password
- [x] **AUTH-02**: User can log in with email and password and remain logged in across browser sessions
- [x] **AUTH-03**: User can log out from any page
- [x] **AUTH-04**: Authenticated routes redirect unauthenticated users to the login page

### Page Analysis Engine (ANALYSIS)

- [ ] **ANALYSIS-01**: User can submit any public URL to trigger a new analysis
- [ ] **ANALYSIS-02**: System fetches the target URL with a configurable timeout and handles redirects safely
- [ ] **ANALYSIS-03**: System extracts title tag, meta description, H1, H2s, H3s, and body text from the page
- [ ] **ANALYSIS-04**: System identifies missing or weak SEO elements and classifies each issue with a severity level (Critical / Warning / Info)
- [ ] **ANALYSIS-05**: System detects thin content (body word count below threshold)
- [ ] **ANALYSIS-06**: System infers the page's primary target keyword from content without requiring user input
- [ ] **ANALYSIS-07**: System produces an overall SEO score from 0 to 100 with a category breakdown
- [ ] **ANALYSIS-08**: All scraped content is sanitized before any further processing to prevent prompt injection

### AI Optimization Engine (AI)

- [ ] **AI-01**: System generates an optimized title tag rewrite (max 60 characters, search intent aligned)
- [ ] **AI-02**: System generates an optimized meta description rewrite (max 160 characters, CTR-focused)
- [ ] **AI-03**: System generates an optimized H1 rewrite aligned with keyword and search intent
- [ ] **AI-04**: Every AI-generated recommendation includes reasoning text explaining why the change improves SEO
- [ ] **AI-05**: AI outputs are returned as validated structured data (Zod-validated JSON schema)
- [ ] **AI-06**: The AI pipeline is hardened against prompt injection from scraped web content

### Dashboard & Results (DASH)

- [ ] **DASH-01**: User sees a URL input form to trigger a new analysis
- [ ] **DASH-02**: User sees a progress indicator during analysis (not a blank screen)
- [ ] **DASH-03**: User sees an analysis results page showing: SEO score, issue list with severity, and AI-generated rewrites
- [ ] **DASH-04**: User sees a side-by-side comparison of original vs AI-optimized elements for title, meta description, and H1
- [ ] **DASH-05**: User can copy any AI-generated element to clipboard with one click
- [ ] **DASH-06**: User can view their analysis history (list of past analyses with URL, date, and score)
- [ ] **DASH-07**: When re-analyzing a URL with prior history, user sees the score delta vs the previous analysis

### Billing & Subscriptions (BILLING)

- [ ] **BILLING-01**: Free tier enforces a limit of 10 analyses per calendar month per user
- [ ] **BILLING-02**: Free tier users see SEO score and issue list but AI-generated rewrites are paywalled
- [ ] **BILLING-03**: User can upgrade to paid tier via Stripe Checkout
- [ ] **BILLING-04**: User can manage their subscription (cancel, update) via Stripe Customer Portal
- [ ] **BILLING-05**: System handles Stripe webhook events for subscription activation, updates, and cancellation
- [ ] **BILLING-06**: Usage increment is atomic — concurrent requests cannot exceed the monthly limit
- [ ] **BILLING-07**: Monthly usage counter resets at the start of each calendar month

---

## v2 Requirements (Deferred)

### SERP & Competitor Analysis
- SERP-01: User can enter a target keyword to retrieve Google SERP results via paid API (SerpAPI / DataForSEO)
- SERP-02: System extracts competitor titles, meta descriptions, and heading structures from SERP results
- SERP-03: System identifies content gaps between user's page and top-ranking competitors

### Extended AI Engine
- EXTAI-01: System generates H2/H3 heading structure suggestions
- EXTAI-02: System generates keyword and semantic term optimization recommendations
- EXTAI-03: System generates content section rewriting suggestions for low-performing sections

### Extended Auth
- EXTAUTH-01: User can reset forgotten password via email link
- EXTAUTH-02: User can log in with Google (OAuth)

### Extended Analysis
- EXTANALYSIS-01: System checks and respects robots.txt before scraping
- EXTANALYSIS-02: System extracts canonical tag, Open Graph tags, and schema markup
- EXTANALYSIS-03: System falls back to a JS-rendering service for JavaScript-heavy pages

### Power User Features
- POWER-01: User can analyze multiple URLs in bulk (CSV upload)
- POWER-02: User can access analysis results via REST API with API key
- POWER-03: User can export analysis results as PDF or CSV

---

## Out of Scope

| Feature | Reason |
|---------|--------|
| Email verification on signup | Deferred — reduces signup friction in v1; add before scale |
| Password reset | Deferred — add in v2 with extended auth |
| OAuth / social login | Deferred — email auth sufficient for v1 validation |
| Team / multi-user workspaces | Not in primary persona for v1; deferred |
| Real-time rank tracking | Requires ongoing crawl infrastructure; not validated need |
| Backlink analysis | Entirely different data source; out of SEO optimization scope |
| Technical site crawl (multi-page) | Screaming Frog territory; not AI-native analysis |
| CMS integrations (WordPress, Webflow) | Different product; deferred to v3+ |
| Readability scoring | Tangential to ProSEOr's positioning |
| Social media optimization | Outside SEO scope |
| White-label / agency features | Premature at v1 stage |

---

## Traceability

_Populated by roadmap creation — 2026-04-21._

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1: Next.js Scaffold, Auth & Database | Complete |
| AUTH-02 | Phase 1: Next.js Scaffold, Auth & Database | Complete |
| AUTH-03 | Phase 1: Next.js Scaffold, Auth & Database | Complete |
| AUTH-04 | Phase 1: Next.js Scaffold, Auth & Database | Complete |
| ANALYSIS-01 | Phase 2: Scraper, Analyzer & Sanitization Pipeline | Pending |
| ANALYSIS-02 | Phase 2: Scraper, Analyzer & Sanitization Pipeline | Pending |
| ANALYSIS-03 | Phase 2: Scraper, Analyzer & Sanitization Pipeline | Pending |
| ANALYSIS-04 | Phase 2: Scraper, Analyzer & Sanitization Pipeline | Pending |
| ANALYSIS-05 | Phase 2: Scraper, Analyzer & Sanitization Pipeline | Pending |
| ANALYSIS-06 | Phase 2: Scraper, Analyzer & Sanitization Pipeline | Pending |
| ANALYSIS-07 | Phase 2: Scraper, Analyzer & Sanitization Pipeline | Pending |
| ANALYSIS-08 | Phase 2: Scraper, Analyzer & Sanitization Pipeline | Pending |
| AI-01 | Phase 3: AI Engine & Analysis Orchestrator | Pending |
| AI-02 | Phase 3: AI Engine & Analysis Orchestrator | Pending |
| AI-03 | Phase 3: AI Engine & Analysis Orchestrator | Pending |
| AI-04 | Phase 3: AI Engine & Analysis Orchestrator | Pending |
| AI-05 | Phase 3: AI Engine & Analysis Orchestrator | Pending |
| AI-06 | Phase 3: AI Engine & Analysis Orchestrator | Pending |
| DASH-01 | Phase 4: User Dashboard & Results UI | Pending |
| DASH-02 | Phase 4: User Dashboard & Results UI | Pending |
| DASH-03 | Phase 4: User Dashboard & Results UI | Pending |
| DASH-04 | Phase 4: User Dashboard & Results UI | Pending |
| DASH-05 | Phase 4: User Dashboard & Results UI | Pending |
| DASH-06 | Phase 4: User Dashboard & Results UI | Pending |
| DASH-07 | Phase 4: User Dashboard & Results UI | Pending |
| BILLING-01 | Phase 5: Billing, Subscriptions & Usage Enforcement | Pending |
| BILLING-02 | Phase 5: Billing, Subscriptions & Usage Enforcement | Pending |
| BILLING-03 | Phase 5: Billing, Subscriptions & Usage Enforcement | Pending |
| BILLING-04 | Phase 5: Billing, Subscriptions & Usage Enforcement | Pending |
| BILLING-05 | Phase 5: Billing, Subscriptions & Usage Enforcement | Pending |
| BILLING-06 | Phase 5: Billing, Subscriptions & Usage Enforcement | Pending |
| BILLING-07 | Phase 5: Billing, Subscriptions & Usage Enforcement | Pending |
