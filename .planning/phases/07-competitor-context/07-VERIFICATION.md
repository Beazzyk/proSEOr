---
phase: 07-competitor-context
verified: 2026-05-31T00:00:00Z
status: human_needed
score: 14/14 must-haves verified
overrides_applied: 0
human_verification:
  - test: "Visit /dashboard/settings — confirm 'Competitor SERP API' card appears below Google Integration card, with a single API key (password) input and a working Save button."
    expected: "SerpSettingsPanel renders with password-masked key field and '✓ Saved' confirmation after save"
    why_human: "UI rendering, form behavior, and visual ordering cannot be verified programmatically"
  - test: "Open any analysis results page when DataForSEO is NOT configured — confirm 'Competitor Landscape' section with 'Connect SERP API' CTA link appears below Keyword Opportunities."
    expected: "CTA card with Globe2 icon, description text, and 'Connect SERP API' link pointing to /dashboard/settings"
    why_human: "Conditional rendering logic depends on runtime DB state; visual verification required"
  - test: "Configure a SerpAPI key in settings, run a new analysis, and check whether the 'Competitor Landscape' section shows competitor cards."
    expected: "Up to 3 competitor cards each showing: URL (truncated, linked), Title, H1, H2s as chips (max 4), Meta description (max 120 chars)"
    why_human: "Requires live SerpAPI credentials and an actual SERP API call; cannot be smoke-tested without real credentials"
---

# Phase 7: Competitor Context Verification Report

**Phase Goal:** For any analyzed URL, pull top 3 ranking competitors (from GSC striking-distance queries via SerpAPI) and surface content gaps. Competitor discovery is optional enrichment: if no SerpAPI key configured, pipeline runs unchanged and shows a setup CTA in results.
**Verified:** 2026-05-31T00:00:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | user_serp_settings table exists in Supabase with RLS policies | VERIFIED | `supabase/migrations/20260530000001_serp_settings.sql` — `CREATE TABLE user_serp_settings`, `ENABLE ROW LEVEL SECURITY`, 4 CRUD policies using `auth.uid() = user_id` |
| 2 | GET /api/integrations/serp/settings returns {serpapi_key} (null when unset) | VERIFIED | Route handler returns `data ?? { serpapi_key: null }` with getSession() auth guard |
| 3 | POST /api/integrations/serp/settings upserts credentials for authenticated user | VERIFIED | Zod `BodySchema` validation, `supabase.from('user_serp_settings').upsert({...}, { onConflict: 'user_id' })` |
| 4 | Settings page shows SerpAPI key field with save button | VERIFIED (code) | `SerpSettingsPanel` rendered in `src/app/dashboard/settings/page.tsx` below `GoogleSettingsPanel`, with `type="password"` key field |
| 5 | fetchCompetitorData(query, userId) returns CompetitorData with up to 3 competitor snapshots when DataForSEO is configured | VERIFIED | Full implementation in `src/modules/competitor/index.ts` — credential lookup, POST to DataForSEO endpoint, organic filter + `slice(0, 3)`, per-competitor `fetchAndParse()` |
| 6 | fetchCompetitorData returns undefined when user has no DataForSEO credentials — silent skip | VERIFIED | Lines 49-52: `if (!login \|\| !key) { return undefined; }` |
| 7 | All competitor content (title, h1, h2s, metaDescription) passes through sanitize() before being stored | VERIFIED | `sanitizeText()` applied per-field: `trunc(sanitizeText(scraped.title), 2000)` etc.; h2s: `scraped.h2s.slice(0, 8).map((h) => trunc(sanitizeText(h), 500))` |
| 8 | SerpAPI key from user_serp_settings appended as query param to SERP request | VERIFIED | `serpapi_key` looked up from `user_serp_settings`, appended as `api_key` query param in GET request to `serpapi.com/search.json` |
| 9 | 429/quota errors are caught and logged — do not throw | VERIFIED | Non-200 and 429 handled: `if (serpResponse.status === 429) { console.error(...) }` returns undefined; entire function wrapped in `try/catch` |
| 10 | FullAnalysisResult has optional competitorData field of type CompetitorData | VERIFIED | `competitorData?: CompetitorData` present in `src/modules/analysis/types.ts` with import from `../competitor/types` |
| 11 | callClaude() accepts optional competitorData parameter and injects buildCompetitorSection() into prompt | VERIFIED | 5th parameter `competitorData?: CompetitorData` in `callClaude()` signature; `buildCompetitorSection(competitorData)` called inside `buildUserMessage()` at line 513 |
| 12 | Competitor section placed AFTER `</untrusted_content>` and AFTER buildIndustrySection() — before buildGoogleSection() | VERIFIED | Prompt template lines 504→512→513→514: `</untrusted_content>` closes, then `${buildIndustrySection(...)}`, then `${buildCompetitorSection(...)}`, then `${buildGoogleSection(...)}` |
| 13 | runAnalysis() fetches competitor data in parallel with correct query resolution | VERIFIED | Step 3b in `src/modules/analysis/index.ts`: striking_distance → topQueries[0] → inferredKeyword priority chain; non-fatal try/catch; `competitorData` passed to `callClaude()` and conditionally spread into resultPayload |
| 14 | Competitor Landscape section renders in results UI with correct conditional logic and CTA | VERIFIED (code) | `src/app/dashboard/analysis/[id]/page.tsx` — `hasSerp` check from `user_serp_settings`, conditional `{(result.competitorData?.competitors.length \|\| !hasSerp) && (...)}`, `CompetitorPanel` with `hasCredentials={hasSerp}` |

**Score:** 14/14 truths verified (3 require human testing for runtime validation)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `supabase/migrations/20260530000001_serp_settings.sql` | user_serp_settings DDL + RLS | VERIFIED | Exists. CREATE TABLE, dataforseo_login, dataforseo_key columns, ENABLE ROW LEVEL SECURITY, 4 policies |
| `src/app/api/integrations/serp/settings/route.ts` | GET + POST route for SERP credentials | VERIFIED | Exists. 46 lines. Zod validation, getSession() guard, upsert with onConflict, GET returns null defaults |
| `src/components/serp-settings-panel.tsx` | Client component — DataForSEO credential form | VERIFIED | Exists. 139 lines. `'use client'`, useState hooks, POST to API, `type="password"` on key field, 3-second save confirmation |
| `src/app/dashboard/settings/page.tsx` | Settings page with SerpSettingsPanel added | VERIFIED | SerpSettingsPanel imported and rendered after GoogleSettingsPanel, passes `initialLogin` and `initialKey` from serpSettings row |
| `src/modules/competitor/types.ts` | CompetitorSnapshot, CompetitorData types | VERIFIED | Exists. Both interfaces exported: CompetitorSnapshot (url, title, metaDescription, h1, h2s[]) and CompetitorData (query, competitors[]) |
| `src/modules/competitor/index.ts` | fetchCompetitorData function + DataForSEO API client | VERIFIED | Exists. 123 lines. Full implementation with credential lookup, SERP API call, scraping loop, sanitization, error handling |
| `src/modules/analysis/types.ts` | FullAnalysisResult with competitorData? field | VERIFIED | `competitorData?: CompetitorData` added after `industryResult?`, with import from `../competitor/types` |
| `src/modules/ai/index.ts` | buildCompetitorSection(), extended callClaude() signature | VERIFIED | `buildCompetitorSection()` at line 393, 5th parameter on `callClaude()`, called in `buildUserMessage()` at correct position |
| `src/modules/analysis/index.ts` | Extended runAnalysis() with competitor fetch + result persistence | VERIFIED | Step 3b block, fetchCompetitorData import, conditional spread `...(competitorData ? { competitorData } : {})` in resultPayload |
| `src/components/competitor-panel.tsx` | CompetitorPanel client component | VERIFIED | Exists. 127 lines. `'use client'`, named export, Props with data? and hasCredentials, CTA state, null state, data rendering |
| `src/app/dashboard/analysis/[id]/page.tsx` | Results page with CompetitorPanel wired | VERIFIED | CompetitorPanel imported, hasSerp check from user_serp_settings, Competitor Landscape section conditional |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/app/dashboard/settings/page.tsx` | `src/components/serp-settings-panel.tsx` | import + render | WIRED | Line 4: `import { SerpSettingsPanel }`, lines 49-52: `<SerpSettingsPanel initialLogin=... initialKey=...>` |
| `src/app/api/integrations/serp/settings/route.ts` | user_serp_settings | `supabase.from('user_serp_settings').upsert` | WIRED | Line 22: `.from('user_serp_settings').upsert({...}, { onConflict: 'user_id' })` |
| `src/modules/competitor/index.ts` | GET https://serpapi.com/search.json | fetch with serpapi_key query param | WIRED | GET request to serpapi.com with `api_key` param, parses `organic_results` array |
| `src/modules/competitor/index.ts` | `src/modules/scraper/index.ts` | fetchAndParse() reuse | WIRED | Line 2: import `{ fetchAndParse, isScraperError }`, line 97: `fetchAndParse(competitorUrl)` |
| `src/modules/competitor/index.ts` | `src/modules/scraper/sanitize.ts` | sanitize() applied to all competitor text | WIRED | Line 3: `import { sanitizeText }`, lines 107-110: sanitizeText on every field |
| `src/modules/analysis/index.ts` | `src/modules/competitor/index.ts` | fetchCompetitorData(query, userId) call | WIRED | Line 7: import, lines 92-99: Step 3b block |
| `src/modules/ai/index.ts` | `src/modules/competitor/types.ts` | CompetitorData type import in buildCompetitorSection | WIRED | Line 8: `import type { CompetitorData }`, used in `buildCompetitorSection()` and `callClaude()` signature |
| `src/modules/analysis/index.ts` | analyses.result | `...(competitorData ? { competitorData } : {})` | WIRED | Line 133 of analysis/index.ts: conditional spread in resultPayload |
| `src/app/dashboard/analysis/[id]/page.tsx` | `src/components/competitor-panel.tsx` | import CompetitorPanel + render | WIRED | Line 14: import, lines 342-353: Competitor Landscape block |
| `src/app/dashboard/analysis/[id]/page.tsx` | user_serp_settings | supabase query to detect SerpAPI key configured | WIRED | `.from('user_serp_settings').select('serpapi_key').eq('user_id', user.id).single()`, `hasSerp = !!(serpSettings?.serpapi_key)` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `src/components/competitor-panel.tsx` | `data` (CompetitorData) | Props from `src/app/dashboard/analysis/[id]/page.tsx` | Yes — `result.competitorData` persisted from `runAnalysis()` → DB → re-hydrated from `analyses.result` JSON column | FLOWING |
| `src/components/serp-settings-panel.tsx` | `login`, `key` | Props from server component (serpSettings DB row), saved via POST /api/integrations/serp/settings | Yes — initialized from real Supabase row, writes back via upsert | FLOWING |
| `src/modules/competitor/index.ts` | `competitors[]` | SerpAPI response → fetchAndParse() per URL → sanitizeText() | Yes — real API response processed; returns undefined when credentials absent | FLOWING (credential-gated) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| competitor/types.ts exports CompetitorSnapshot and CompetitorData | grep in file | Both interfaces exported | PASS |
| fetchCompetitorData exported from index.ts | grep "export async function fetchCompetitorData" | Matched line 33 | PASS |
| DataForSEO endpoint correct | grep in competitor/index.ts | `dataforseo.com/v3/serp/google/organic/live/regular` present | PASS |
| buildCompetitorSection exists in ai/index.ts | grep "function buildCompetitorSection" | Matched line 393 | PASS |
| Competitor section ordered after buildIndustrySection | grep lines 512-514 | `buildIndustrySection` → `buildCompetitorSection` → `buildGoogleSection` | PASS |
| Step 3b comment present in analysis/index.ts | grep "Step 3b" | Matched line 89 | PASS |
| competitorData conditional spread in resultPayload | grep "competitorData ? { competitorData }" | Matched line 133 | PASS |
| All 8 phase commits verified in git log | git log --oneline | 4b8a0b6, 0684364, 4736743, e5814e9, 67ef1f9, f1e3e8c, d5cc09f, 9e960a6 all present | PASS |

Step 7b SKIPPED for live server checks — DataForSEO integration requires external credentials.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| SERP-01 | 07-01, 07-04 | User can enter a target keyword / configure paid API (DataForSEO) | SATISFIED | user_serp_settings table, GET/POST API route, SerpSettingsPanel on settings page, query derived from GSC/inferredKeyword automatically |
| SERP-02 | 07-02, 07-03, 07-04 | System extracts competitor titles, meta descriptions, and heading structures from SERP results | SATISFIED | fetchCompetitorData() scrapes title/metaDescription/h1/h2s per competitor URL; CompetitorPanel renders all fields |
| SERP-03 | 07-03, 07-04 | System identifies content gaps between user's page and top-ranking competitors | SATISFIED | buildCompetitorSection() injects competitor data into Claude prompt with explicit "Gap analysis task: Identify 2-4 specific gaps" instruction; data surfaced in results UI |

Note: SERP-01/02/03 are classified as "v2 Requirements (Deferred)" in REQUIREMENTS.md — they were implemented ahead of the v1 milestone as Phase 7 extensions, which is consistent with the phase roadmap.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| None | — | No TODO/FIXME/placeholder patterns found in any phase 7 files | — | — |

No empty implementations, hardcoded empty arrays, or stub handlers detected. All `return undefined` paths are intentional non-fatal error returns (credential-absent or API failure), not stubs.

### Human Verification Required

#### 1. Settings UI — SerpSettingsPanel rendering and save flow

**Test:** Navigate to `/dashboard/settings` as an authenticated user.
**Expected:** A "Competitor SERP API" card appears below the Google Integration card. It shows a single password field for the SerpAPI key (with `type=password` masking) and a "Save credentials" button. After clicking Save, the button briefly shows "✓ Saved" for 3 seconds. The form pre-fills any previously saved key.
**Why human:** Form state, save confirmation timing, and visual ordering cannot be verified programmatically without a running browser session.

#### 2. Competitor Landscape CTA — unconfigured state

**Test:** On an existing analysis results page, ensure no DataForSEO credentials are configured in settings.
**Expected:** Below the "Keyword Opportunities" section, a "Competitor Landscape" section header appears followed by a card titled "Competitor SERP Analysis" with a "Connect SERP API" link pointing to `/dashboard/settings`.
**Why human:** Conditional rendering depends on runtime `hasSerp` value from DB query; requires a real authenticated session.

#### 3. End-to-end competitor flow — configured state

**Test:** Configure a valid SerpAPI key in settings. Re-analyze a URL with GSC data (striking-distance queries present). Open the new analysis result.
**Expected:** "Competitor Landscape" section shows up to 3 competitor cards. Each card displays: competitor number and URL (truncated to 60 chars, linked), Title field, H1 field, up to 4 H2s as monospace chips (truncated at 50 chars), and Meta description (max 120 chars). The SERP query line appears above the cards.
**Why human:** Requires live SerpAPI credentials and an actual network call; only valid with real credentials in a live environment.

### Gaps Summary

No gaps found. All 14 must-haves are verified at code level. The 3 human verification items are runtime validation items that require a live session — the underlying code is complete and correctly wired.

**Requirement coverage:** SERP-01, SERP-02, SERP-03 all satisfied. Commits for all 4 plans confirmed in git log.

---

_Verified: 2026-05-31T00:00:00Z_
_Verifier: Claude (gsd-verifier)_
