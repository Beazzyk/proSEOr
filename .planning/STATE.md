---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
current_phase: 2
status: planning
last_updated: "2026-04-21T16:24:08.097Z"
progress:
  total_phases: 6
  completed_phases: 1
  total_plans: 7
  completed_plans: 7
  percent: 100
---

# ProSEOr State

**Project:** ProSEOr
**Milestone:** v1.0
**Current phase:** 2
**Last updated:** 2026-04-21

---

## Phase Status

| Phase | Name | Status |
|-------|------|--------|
| 1 | Next.js Scaffold, Auth & Database | Ready to execute (7 plans) |
| 2 | Scraper, Analyzer & Sanitization Pipeline | Not started |
| 3 | AI Engine & Analysis Orchestrator | Not started |
| 4 | User Dashboard & Results UI | Not started |
| 5 | Billing, Subscriptions & Usage Enforcement | Not started |
| 6 | Rate Limiting, Error Handling & Production Hardening | Not started |

---

## Current Position

Phase: 1 (Next.js Scaffold, Auth & Database) — EXECUTING
Plan: 1 of 7
**Phase:** 1 — Next.js Scaffold, Auth & Database
**Plan:** Not started
**Status:** Ready to plan
**Progress:** ░░░░░░░░░░ 0/6 phases complete

---

## Performance Metrics

| Metric | Value |
|--------|-------|
| Phases complete | 0/6 |
| Requirements mapped | 28/28 |
| Plans written | 0 |
| Plans complete | 0 |

---

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Anthropic Claude as AI provider | Strong structured output support, excellent instruction-following, suitable for deterministic JSON outputs | Confirmed |
| Paid SERP API for competitor data | Google blocks scrapers; legal risk; paid APIs are reliable and legally safe | Deferred to v2 |
| Web dashboard as primary interface | Primary user (marketer/founder) is non-technical; UI-first beats API-first for this persona | Confirmed |
| Subscription tiers (free + paid) | Standard SaaS monetization; free tier drives acquisition, paid drives revenue | Confirmed |
| URL analysis + AI engine for MVP | Validates core value proposition without SERP complexity; ship fast | Confirmed |
| Supabase for auth + database | Red Sky standard; handles auth, Postgres, and edge functions in one platform | Confirmed |
| Vercel for deployment | Red Sky standard; preview deployments per PR, seamless Next.js integration | Confirmed |
| Next.js as framework | Vercel-native, TypeScript-first, API routes + frontend in one repo | Confirmed |
| Stripe for billing | Industry standard for SaaS subscription management | Confirmed |
| Prompt injection protection | All scraped content is untrusted external data — must sanitize before passing to Claude | Non-negotiable |
| Free tier paywalls AI rewrites, not analysis count | Stronger conversion lever; free users see score + issues, paid unlocks rewrites | Confirmed (from research) |
| Claude called via forced tool_use | Deterministic JSON output; schema-breaking injections caught at Zod boundary | Confirmed (from research) |
| Upstash Redis for rate limiting | Serverless-native; HTTP-based; replaces Vercel KV (deprecated Dec 2024) | Confirmed (from research) |
| Cheerio + native fetch for scraping | Only viable on Vercel serverless — no browser binary; Playwright/Puppeteer exceed 250MB limit | Confirmed (from research) |
| buildComparisonPrompt sends only numbers/booleans to Claude | No scraped text in comparison prompt — security enforced by data type, not XML fence (T-11-01) | Confirmed (Phase 11 Plan 01) |
| Step 4c logs err.name not err.message | Captures 'TimeoutError' string for timeout identification; consistent with PATTERNS.md non-fatal pattern | Confirmed (Phase 11 Plan 01) |
| WhyCompetitorsPanel is a Server Component | Data arrives as props from server-rendered results page; no client-side state needed; no 'use client' required | Confirmed (Phase 11 Plan 02) |
| hasAnyMetric guard on rows.some(r => r.avgCompetitor !== null) | Rows can exist from computeCompetitorComparison but all avgCompetitor values may be null if all competitors failed scraping | Confirmed (Phase 11 Plan 02) |

---

## Accumulated Context

### Architecture Decisions

- Module structure: `src/modules/` holds all business logic; `src/app/` is routing only
- Two-layer prompt injection defense: sanitize-html in scraper layer + `<untrusted_content>` XML wrapping in AI layer
- Atomic usage increment: `UPDATE ... SET count = count + 1 WHERE count < limit RETURNING count`
- Stripe webhooks: always `request.text()` before `constructEvent()` — never `request.json()` first
- `SUPABASE_SERVICE_ROLE_KEY` must never be in a `NEXT_PUBLIC_` var; RLS on all user tables
- `export const maxDuration = 60` on the analyze route; `AbortSignal.timeout(15_000)` on scraper fetch

### Todos

- Spike Claude Sonnet vs Opus on real URLs before Phase 3 commits to a model
- Decide on analysis latency UX: 30s acceptable for v1; SSE streaming is a v2 option
- Add robots.txt compliance check to scraper (currently a v2 item per research open questions)

### Blockers

(none)

---

## Session Continuity

**Last session:** 2026-06-03 — Executed Phase 14: Industry Intelligence v3. 2 plans, 2 waves. 14-01: education.ts + finance.ts playbooks, EducationEntities/FinanceEntities in types.ts, detect.ts schema/keyword/URL/Haiku extensions + detectLocalServiceSubtype(), local-service.ts subtype map (DentalPlaybook/SalonPlaybook/PlumbingPlaybook + LOCAL_SERVICE_SUBTYPES), action-plan subtype dispatch. 14-02: extractEducationEntities + extractFinanceEntities in entities.ts, index.ts re-exports. 237/237 tests green. Code review: 0 critical, 3 warnings (WR-01 licenseNumber optional, WR-02 unknown path entities, WR-03 URL decode). Verification: passed 17/17.
**Next action:** Plan or execute next phase — run /gsd-progress to check roadmap

---

## Open Questions (from Research)

| Question | Recommended Answer | Status |
|----------|-------------------|--------|
| Free tier includes AI rewrites? | No — free shows issues + score; paid unlocks rewrites | Resolved: confirmed |
| Target keyword: user-input or inferred? | Optional field; Claude infers and surfaces its inference when not provided | Resolved: inferred |
| Analysis latency target? | 30s acceptable for v1; add SSE streaming in v2 if users complain | Open |
| Claude Sonnet vs Opus? | Start Sonnet; spike both on real URLs before committing to model | Open — spike in Phase 3 |
| Vercel Hobby vs Pro for launch? | Hobby sufficient for v1 (Fluid Compute = 300s); upgrade when usage demands | Open |
| robots.txt compliance? | Yes — check before scraping; add to scraper module | Deferred to v2 |
| JS-rendered page fallback? | V1 limitation: document clearly; V2 use Browserless/ScrapingBee | Deferred to v2 |
