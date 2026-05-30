# Phase 7: Competitor Context — Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-30
**Phase:** 07-competitor-context
**Areas discussed:** Competitor discovery, Content gap depth, UI placement & format, Caching strategy

---

## Competitor Discovery

| Option | Description | Selected |
|--------|-------------|----------|
| DataForSEO SERP API | Auto-discover top 3 URLs ranking for GSC striking-distance queries. ~$0.002/query | ✓ |
| Manual competitor URLs | User pastes 1-3 URLs themselves. Zero API cost. | |
| Hybrid (manual + SERP API) | Manual primary, SERP API optional enhancement | |

**User's choice:** DataForSEO SERP API  
**Notes:** Optional integration — works without it, shows setup CTA if not configured.

### Count & Query Source

| Option | Selected |
|--------|----------|
| Top 3 | ✓ |
| Top 5 | |
| User-configurable | |

| Option | Selected |
|--------|----------|
| GSC striking-distance queries | ✓ |
| Inferred keyword only | |
| GSC first, inferred fallback | |

---

## Content Gap Depth

| Option | Description | Selected |
|--------|-------------|----------|
| Title + H1 + H2s + meta description | 4 most impactful SEO elements | ✓ |
| Title + H1 only | Minimal and fast | |
| Full content including body keywords | Richest but complex | |

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — inject into Claude prompt | Claude produces gap recommendations | ✓ |
| No — raw data, UI computes gaps | Comparison table only | |
| Separate optional gap analysis call | Two-step UX | |

---

## UI Placement & Format

| Option | Selected |
|--------|----------|
| New section on existing results page | ✓ |
| Dedicated /competitors sub-page | |
| Modal/drawer | |

| Option | Selected |
|--------|----------|
| Comparison cards (one per competitor) | ✓ |
| Single comparison table | |
| Gap list only | |

---

## Caching Strategy

| Option | Selected |
|--------|----------|
| Cache per analysis in DB (analyses.result JSON) | ✓ |
| No caching — always fetch fresh | |
| Separate competitors table with TTL | |

| Option | Selected |
|--------|----------|
| Always as part of /api/analyze (if configured) | ✓ |
| Lazy — triggered after main analysis | |
| On-demand — user clicks button | |

---

## Claude's Discretion

- DataForSEO API endpoint selection
- Exact prompt wording for competitor gap analysis task
- Whether new `user_serp_settings` table or extend `user_google_settings`
- Error handling for rate limits and quota exhaustion

## Deferred Ideas

- Manual competitor URL input
- Body text/keyword gap analysis (Phase 8)
- Backlink signal summary (different API required)
- More than 3 competitors
