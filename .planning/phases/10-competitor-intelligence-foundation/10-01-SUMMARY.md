---
phase: 10-competitor-intelligence-foundation
plan: 01
subsystem: api
tags: [competitor, serp, relevance-scoring, ssrf, vitest, typescript]

# Dependency graph
requires:
  - phase: 07-competitor-landscape
    provides: CompetitorSnapshot type, fetchCompetitorData, SerpAPI integration
  - phase: 02-scraper-analyzer-pipeline
    provides: fetchAndParse, isScraperError, SanitizedPage shape
  - phase: 09-ai-action-plan-keyword-priority
    provides: IndustryResult, Industry types from vertical module
provides:
  - buildSerpQueries: industry+location-aware SERP query candidates for hospitality/real_estate/local_service/ecommerce
  - scoreCompetitorRelevance: deterministic 0-100 scoring by domain type, title keywords, content type
  - isSafeCompetitorUrl: SSRF guard blocking localhost/127.0.0.1/private IP ranges/IPv6 loopback
  - detectFaq: FAQ section detection via H2/H3/bodyText pattern matching (6 Polish/English patterns)
  - computeLocalKeywordDensity: (location occurrences / wordCount) × 100
  - Extended CompetitorSnapshot with relevanceScore (required) + 6 optional body metric fields
  - Relevance filter: discard < 40 score; keep top 3 minimum safeguard
  - gl=pl&hl=pl for industry-aware queries; gl=us&hl=en for fallback path
  - 32 unit tests covering all COMP-07/08/01/02 behaviors
affects:
  - 10-02 (wave 2 - wires industryResult into analysis pipeline)
  - phase 11 (reads relevanceScore and body metrics from persisted analysis results)
  - phase 12 (body metrics used for competitor gap analysis)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Industry-aware SERP query building with template substitution and fallback chain
    - Deterministic 3-component relevance scoring (URL domain 60 + title keywords 30 + content type 10)
    - SSRF guard as first-class function called before every fetchAndParse on external URLs
    - Helpers exported from module for unit testing without test-only flag tricks

key-files:
  created:
    - tests/unit/competitor.test.ts
  modified:
    - src/modules/competitor/types.ts
    - src/modules/competitor/index.ts

key-decisions:
  - "relevanceScore is required (not optional) on CompetitorSnapshot — forces callers to handle scoring; UI uses ?? 0 for old DB rows"
  - "Helpers exported without NODE_ENV guard — simpler; production callers only import fetchCompetitorData"
  - "IPv6 loopback check uses both '::1' and '[::1]' — Node.js URL parser returns brackets in hostname property"
  - "Minimum safeguard keeps top 3 competitors when all score below 40 — never returns 0 competitors"
  - "Ecommerce templates omit {location} token — product queries don't need city for discovery"

patterns-established:
  - "SSRF guard pattern: isSafeCompetitorUrl called at SERP scoring stage AND again before fetchAndParse (double-check, cheap)"
  - "Industry template pattern: INDUSTRY_SERP_TEMPLATES keyed by Industry type, with token substitution and empty-token skip"
  - "Non-fatal scrape pattern: ScraperError on competitor page → partial snapshot with only scored fields; loop continues"

requirements-completed:
  - COMP-07
  - COMP-08
  - COMP-01
  - COMP-02

# Metrics
duration: ~2h (including socket reconnect recovery)
completed: 2026-06-02
---

# Phase 10-01: Competitor Intelligence Foundation Summary

**Industry-aware SERP query selection, deterministic relevance scoring (booking.com ≥ 90, lubimyczytac.pl < 40), SSRF guard, body metric scraping, and 32 unit tests extending the competitor module to fix the garbage-in problem**

## Performance

- **Duration:** ~2h (Tasks 1-2 by executor agent; Task 3 completed inline after socket recovery)
- **Completed:** 2026-06-02
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- Extended `CompetitorSnapshot` with `relevanceScore` (required) and 6 optional body metric fields (`wordCount`, `hasFaq`, `schemaMarkupPresent`, `imageAltCount`, `h2Count`, `localKeywordDensity`)
- Implemented `buildSerpQueries` — hospitality pages now get "apartament szklarska poręba" not generic queries; falls back to `inferredKeyword` for unknown industry or missing city
- Implemented `scoreCompetitorRelevance` — booking.com scores 90+, lubimyczytac.pl < 40, facebook.com = 0; disqualifies social/unrelated domains before deep scraping
- Implemented `isSafeCompetitorUrl` SSRF guard — blocks localhost, 127.0.0.1, 192.168.x.x, 10.x.x.x, 172.16-31.x.x, ::1 and [::1]
- Relevance filter: discards competitors scoring < 40; keeps top 3 minimum even when all score below threshold (never 0 competitors)
- Uses `gl=pl&hl=pl` for industry-aware queries and `gl=us&hl=en` for fallback
- 32 unit tests pass covering all COMP-07/08/01/02 behaviors

## Task Commits

1. **Task 1: Extend CompetitorSnapshot type** — `bf378ac` (feat(10-01))
2. **Task 2: Implement helpers + extend fetchCompetitorData** — `d9b4b86` (feat(10-01))
3. **Task 3: Unit tests** — `b49e27c` (test(10-01))

## Files Created/Modified
- `src/modules/competitor/types.ts` — Added 7 new fields: `relevanceScore` (required), `wordCount`, `hasFaq`, `schemaMarkupPresent`, `imageAltCount`, `h2Count`, `localKeywordDensity`
- `src/modules/competitor/index.ts` — Complete rewrite with 6 exported helpers + extended fetchCompetitorData signature
- `tests/unit/competitor.test.ts` — 32 unit tests across 5 describe blocks

## Decisions Made
- `relevanceScore` typed as `number` (required) on CompetitorSnapshot to force callers to score before storing; UI uses `?? null` guard for old DB rows that predate Phase 10
- Helpers exported without `NODE_ENV === 'test'` guard — simpler approach; production callers import only `fetchCompetitorData`
- IPv6 loopback check covers both `::1` and `[::1]` — discovered Node.js URL parser includes brackets in `hostname` for IPv6 literals

## Deviations from Plan

### Auto-fixed Issues

**1. [Bug] IPv6 loopback hostname includes brackets in Node.js URL parser**
- **Found during:** Task 3 (unit tests)
- **Issue:** `isSafeCompetitorUrl('http://[::1]/path')` returned `true` because `new URL().hostname` returns `[::1]` (with brackets), not `::1`
- **Fix:** Added `host === '[::1]'` check alongside `host === '::1'`
- **Files modified:** `src/modules/competitor/index.ts`
- **Verification:** `isSafeCompetitorUrl` test now passes
- **Committed in:** `b49e27c` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (implementation bug in IPv6 handling)
**Impact on plan:** Essential correctness fix. No scope creep.

## Issues Encountered
- Executor agent socket disconnected after Task 2 commit (2h runtime). Task 3 and SUMMARY.md were completed inline after merging the worktree. No data loss — worktree branch preserved both commits.

## User Setup Required
None - no external service configuration required. SERP_API_KEY is already configured from Phase 7.

## Next Phase Readiness
- Wave 2 (10-02) can now proceed: `fetchCompetitorData` has the new `industryResult?: IndustryResult` optional parameter
- All helpers exported — analysis module can call `fetchCompetitorData(serpQuery, userId, industryResult)` directly
- Phases 11 and 12 can read `relevanceScore` and body metrics from persisted JSONB analysis results

---
*Phase: 10-competitor-intelligence-foundation*
*Completed: 2026-06-02*
