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

## v2.0 Requirements

### AI Action Plan (ACT)

- [ ] **ACT-01**: Analysis results page shows a "Top 3 Actions" card at the very top, above the score and all other sections
- [ ] **ACT-02**: Each action card shows a title, expected impact (High/Medium/Low), and a one-sentence rationale tailored to the specific page
- [ ] **ACT-03**: Actions are generated by a dedicated Claude call that receives the full analysis result and selects the 3 highest-ROI changes
- [ ] **ACT-04**: Keyword Opportunities table shows a Priority column (High/Medium/Low) computed from GSC impressions × (1 − position/100) × (1 − difficulty/100)

### Competitor Intelligence Foundation (COMP)

- [ ] **COMP-07**: SERP query selection for competitor analysis is industry-aware — for `hospitality` pages, candidates are accommodation queries (e.g. "apartament [city]", "nocleg [city]"), not arbitrary top GSC queries; query templates are defined per industry in the vertical playbook
- [ ] **COMP-08**: Each fetched competitor URL receives a Relevance Score (0–100) based on URL pattern, page title, and detected content type matching the analyzed page's industry; competitors scoring below 40 are discarded before scraping
- [ ] **COMP-01**: The competitor module fetches full body HTML of each competitor page and extracts: word count, presence of FAQ section, image alt text count, H2 count, local keyword density
- [ ] **COMP-02**: Competitor body scraping is non-fatal — if a competitor page is unreachable, the pipeline continues with available data
- [ ] **COMP-03**: Extended CompetitorSnapshot is persisted in the analyses JSONB result alongside existing title/H1/H2/meta data
- [x] **COMP-04**: Analysis results page shows a "Why Competitors Outrank You" panel with a metrics comparison table (user vs avg competitor) for word count, FAQ, local keywords, schema markup, image alt text
- [x] **COMP-05**: The comparison panel includes an AI-generated paragraph (2–4 sentences) explaining what competitors do better and the ranking impact
- [x] **COMP-06**: The existing raw Competitor Landscape panel is replaced by the Why Competitors Outrank You panel

### Content Gap Analysis (GAP)

- [ ] **GAP-01**: Claude compares topics mentioned in competitor body text against the user's page body and produces a list of missing topics
- [ ] **GAP-02**: Each missing topic entry shows the topic name, how many competitors mention it (e.g. "3/3"), and an estimated SEO impact (High/Medium/Low)
- [ ] **GAP-03**: Content Gap panel is displayed below the Why Competitors Outrank You panel on the results page

### Industry Intelligence v2 (VERT-V2)

- [x] **VERT-11**: System detects and handles `healthcare` industry with appropriate playbook (clinic keywords, trust signals, local SEO patterns)
- [x] **VERT-12**: System detects and handles `legal` industry with appropriate playbook (practice area keywords, local bar association signals, trust elements)
- [x] **VERT-13**: System detects and handles `restaurant` industry with appropriate playbook (menu keywords, location signals, reservation and review schema)
- [x] **VERT-14**: System detects and handles `saas` industry with appropriate playbook (feature keywords, comparison intent, trial/demo CTAs)

### Industry Intelligence v3 (VERT-V3)

- [x] **VERT-21**: System detects and handles `education` industry with full playbook (MEN certification trust signals, pedagogical credentials, local school and online course subtypes, benchmarks)
- [x] **VERT-22**: System detects and handles `finance` industry with full playbook (YMYL signals, KNF license requirement, regulatory disclaimers, local financial services subtypes, benchmarks)
- [x] **VERT-23**: System dispatches `local_service` pages to subtype-specific playbooks (dental, salon, plumbing) via keyword detection; falls back to generic LocalServicePlaybook for unrecognized subtypes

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
| ACT-01 | Phase 9: AI Action Plan + Keyword Priority | Complete |
| ACT-02 | Phase 9: AI Action Plan + Keyword Priority | Complete |
| ACT-03 | Phase 9: AI Action Plan + Keyword Priority | Complete |
| ACT-04 | Phase 9: AI Action Plan + Keyword Priority | Complete |
| COMP-07 | Phase 10: Competitor Intelligence Foundation | Planned |
| COMP-08 | Phase 10: Competitor Intelligence Foundation | Planned |
| COMP-01 | Phase 10: Competitor Intelligence Foundation | Planned |
| COMP-02 | Phase 10: Competitor Intelligence Foundation | Planned |
| COMP-03 | Phase 10: Competitor Intelligence Foundation | Planned |
| COMP-04 | Phase 11: Why Competitors Outrank You | Complete |
| COMP-05 | Phase 11: Why Competitors Outrank You | Complete |
| COMP-06 | Phase 11: Why Competitors Outrank You | Complete |
| GAP-01 | Phase 12: Content Gap Analysis | Planned |
| GAP-02 | Phase 12: Content Gap Analysis | Planned |
| GAP-03 | Phase 12: Content Gap Analysis | Planned |
| VERT-11 | Phase 13: Industry Intelligence v2 | Complete |
| VERT-12 | Phase 13: Industry Intelligence v2 | Complete |
| VERT-13 | Phase 13: Industry Intelligence v2 | Complete |
| VERT-14 | Phase 13: Industry Intelligence v2 | Complete |
