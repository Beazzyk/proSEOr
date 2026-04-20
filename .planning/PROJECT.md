# ProSEOr

## What This Is

ProSEOr is a production-grade AI-powered SEO optimization SaaS. Users paste a URL or raw content, and the system analyzes the page from an SEO and conversion perspective — then delivers structured, AI-generated recommendations to improve organic rankings and CTR.

The core insight: most SEO tools give data. ProSEOr gives decisions. Every output is an actionable recommendation with reasoning, not a raw metric.

## Core Value

**One-click SEO analysis that tells non-technical users exactly what to change and why.**

A marketer or SaaS founder should be able to paste a URL, read the output, and immediately know the highest-leverage changes to make — without needing to understand SEO theory.

## Who It's For

**Primary:** Marketers and SaaS founders — non-technical users who want clear, action-oriented recommendations. No SEO expertise assumed.

**Secondary:** SEO specialists and content creators who want speed and AI-generated drafts for titles, meta descriptions, and content structure.

## Context

Greenfield project. No existing codebase. Built from scratch as a modular AI SaaS.

Development discipline enforced via:
- GSD workflow (spec-driven, phase-by-phase)
- `project-rules.md` as single source of truth for architecture, security, and coding standards
- Spec-driven development: spec before implementation, every phase

## v1 Scope — What We're Building

### Module 1: Page Analysis Engine
- Fetch and scrape any public URL (title, meta tags, H1/H2/H3, body content, schema markup)
- Extract semantic structure and keyword usage patterns
- Detect missing or weak SEO elements (no meta description, missing H1, thin content, etc.)
- Score page against SEO best practices

### Module 2: AI SEO Optimization Engine (Claude)
- Generate improved title tags (CTR-optimized, search intent aligned)
- Generate improved meta descriptions
- Suggest H1/H2/H3 structure improvements
- Recommend keyword optimizations and semantic enrichment
- Provide content rewriting suggestions for low-performing sections
- Return structured JSON: issues → priority → rewritten elements → reasoning

### Module 3: User Dashboard
- URL input interface (paste URL or raw content)
- Analysis results view with prioritized recommendations
- Side-by-side: original vs AI-optimized elements
- Copy-to-clipboard for all generated elements
- Analysis history per user account

### Module 4: Auth & Subscription
- Email/password auth (Supabase)
- Subscription tiers: Free (10 analyses/mo) + Paid plans
- Stripe billing integration
- Usage tracking and limit enforcement

## v2 Scope (Deferred)

- SERP & competitor analysis via paid SERP API (SerpAPI / DataForSEO / ValueSERP)
  - Analyze Google search results for target keywords
  - Extract competitor titles, meta descriptions, headings
  - Identify content gaps and ranking patterns
- API access for developers and power users
- Bulk URL analysis
- White-label / agency features
- Scheduled re-analysis and rank tracking

## Out of Scope (v1)

- Building a custom Google scraper — legal gray area, use paid API when SERP is added
- Mobile app — web dashboard only
- Real-time rank tracking — batch analysis model only
- CMS integrations (WordPress plugin, etc.) — v3+
- Team / multi-user workspaces — solo user accounts only in v1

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

## Architecture Principles

- **Modular monolith** — clear module boundaries, no premature microservices split
- **Separation of layers:** frontend → API → service → AI → scraping
- **Security-first:** all external input (URLs, scraped content, user input) is untrusted
- **Deterministic AI outputs:** Claude always returns structured JSON, not freeform text
- **Prompt injection hardening:** scraped web content is never interpolated raw into AI prompts

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] User can create account with email/password
- [ ] User can log in and stay logged in across sessions
- [ ] User can paste a URL and trigger an SEO analysis
- [ ] System fetches and parses the target URL's SEO-relevant content
- [ ] System identifies SEO issues and scores the page
- [ ] AI generates improved title tags, meta descriptions, and heading structure
- [ ] AI provides keyword optimization recommendations
- [ ] AI provides content rewriting suggestions with reasoning
- [ ] Results are returned as structured output (issues, priority, rewrites, reasoning)
- [ ] User sees a dashboard with side-by-side original vs optimized elements
- [ ] User can copy any AI-generated element to clipboard
- [ ] User can view their analysis history
- [ ] Free tier enforces 10 analyses/month limit
- [ ] Paid tier removes or raises analysis limits
- [ ] Stripe checkout flow for upgrading from free to paid

### Out of Scope

- SERP/competitor analysis — deferred to v2
- Developer API — deferred to v2
- Team accounts — deferred to v2
- Rank tracking — deferred to v2
- Mobile app — not planned

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-21 after initialization*
