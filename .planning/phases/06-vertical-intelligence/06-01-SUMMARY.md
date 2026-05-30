---
phase: 06-vertical-intelligence
plan: "01"
subsystem: vertical-intelligence
tags: [classifier, entity-extraction, schema-org, industry-detection, seo]
dependency_graph:
  requires: []
  provides:
    - src/modules/vertical/types.ts
    - src/modules/vertical/detect.ts
    - src/modules/vertical/entities.ts
    - src/modules/vertical/index.ts
    - src/modules/vertical/playbooks/real-estate.ts
    - src/modules/vertical/playbooks/hospitality.ts
    - src/modules/vertical/playbooks/local-service.ts
    - src/modules/vertical/playbooks/ecommerce.ts
  affects:
    - src/modules/scraper/types.ts
    - src/modules/scraper/index.ts
    - src/modules/analyzer/types.ts
    - src/modules/analyzer/index.ts
tech_stack:
  added: []
  patterns:
    - Hierarchical confidence waterfall classifier (5 tiers)
    - Dictionary-bounded regex entity extraction (security)
    - Local Anthropic client in detect.ts (no circular dependency)
    - Stub playbook pattern for plan 06-02 to fill
key_files:
  created:
    - src/modules/vertical/types.ts
    - src/modules/vertical/detect.ts
    - src/modules/vertical/entities.ts
    - src/modules/vertical/index.ts
    - src/modules/vertical/playbooks/real-estate.ts
    - src/modules/vertical/playbooks/hospitality.ts
    - src/modules/vertical/playbooks/local-service.ts
    - src/modules/vertical/playbooks/ecommerce.ts
    - tests/unit/vertical-detect.test.ts
    - tests/unit/vertical-entities.test.ts
  modified:
    - src/modules/scraper/types.ts
    - src/modules/scraper/index.ts
    - src/modules/analyzer/types.ts
    - src/modules/analyzer/index.ts
    - tests/unit/analyzer.test.ts
    - tests/unit/analyze-route.test.ts
decisions:
  - "Stub playbooks created in this plan to allow TypeScript to compile; plan 06-02 fills them with real playbook content"
  - "haikuClient instantiated locally in detect.ts (not imported from ai/index) to prevent circular dependency"
  - "normalizeSchemaType() strips schema.org full-URL prefix before matching to handle both short and full-URL @type values"
  - "Class-based vi.mock for Anthropic in vertical-detect.test.ts — module-level constructor requires class not plain function"
metrics:
  duration: "~25 minutes"
  completed: "2026-05-30"
  tasks_completed: 3
  files_created: 12
  files_modified: 4
---

# Phase 6 Plan 01: Vertical Intelligence Core Module Summary

Hierarchical industry classifier with 5-tier confidence waterfall, per-vertical entity extraction using dictionary-bounded regex, and ogType field threading through the scraper/analyzer pipeline.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Scraper ogType + vertical types and entities | 98b516f | scraper/types.ts, scraper/index.ts, analyzer/types.ts, analyzer/index.ts, vertical/types.ts, vertical/entities.ts, playbooks/* |
| 2 | detectIndustry() hierarchical classifier | aa80fc6 | vertical/detect.ts |
| 3 | Barrel index.ts and compile check | b6d4326 | vertical/index.ts |

## What Was Built

### New Module: src/modules/vertical/

**types.ts** — Canonical type definitions:
- `Industry` union type: `real_estate | hospitality | local_service | ecommerce | healthcare | education | saas | finance | unknown`
- `KeywordSource` type: `gsc_direct | gsc_semantic | industry_pattern | inferred`
- Per-vertical entity interfaces: `RealEstateEntities`, `HospitalityEntities`, `LocalServiceEntities`, `EcommerceEntities`
- `VerticalEntities` union type
- `IndustryResult` with confidence on 0-1 scale
- `IndustryPlaybook` interface

**entities.ts** — Entity extraction with dictionary-bounded regex:
- `KNOWN_CITIES` (15 Polish cities)
- `KNOWN_DISTRICTS` (18 districts: Warsaw + Kraków)
- `KNOWN_SERVICE_TYPES` (12 service types)
- `extractEntities(page, industry)` dispatches to per-vertical extractors

**detect.ts** — Hierarchical classifier:
- Tier 1: `classifyBySchema()` — schema.org @type normalization, confidence 0.95
- Tier 2: `classifyByUrl()` — URL slug pattern matching, confidence 0.90
- Tier 3: `classifyByOgType()` — bounded og:type matching (product/product.item), confidence 0.80
- Tier 4: `classifyByHeuristics()` — keyword dictionary matching, confidence 0.60-0.85
- Tier 5: `classifyByHaiku()` — Claude Haiku fallback, only when total confidence < 0.60
- `HAIKU_MODEL = 'claude-haiku-4-5-20251001'`
- `normalizeSchemaType()` handles full-URL and short-form schema.org types
- Non-fatal: detectIndustry() wraps everything in try/catch, returns unknown on failure

**playbooks/**: Stub files for real-estate, hospitality, local-service, ecommerce to be filled in plan 06-02.

### Modified Files

**scraper/types.ts** — Added `ogType: string` to `SanitizedPage` interface in Open Graph block.

**scraper/index.ts** — Extract `og:type` meta tag in `parseHtml()`, included in return object.

**analyzer/types.ts** — Added `ogType: string` to `ExtractedElements` interface.

**analyzer/index.ts** — Thread `ogType: page.ogType` through `extractedElements` mapping.

### Tests

- `tests/unit/vertical-entities.test.ts` — 14 tests covering KNOWN_CITIES, KNOWN_DISTRICTS, extractEntities per-vertical (rooms+sqm, cities, districts, star rating, service types, price)
- `tests/unit/vertical-detect.test.ts` — 18 tests covering tiers 1-4, unknown fallback, result structure
- Fixed `makePage()` in `analyzer.test.ts` and `analyze-route.test.ts` to include `ogType: ''`

## Verification Results

```
npx tsc --noEmit  → exit code 0 (no TypeScript errors)
npx vitest run    → 89/89 tests passing across 8 test files
```

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test mock needed class-based constructor**
- **Found during:** Task 2 test run
- **Issue:** `haikuClient = new Anthropic(...)` at module-level requires a class constructor, not a plain object factory
- **Fix:** Changed `vi.mock('@anthropic-ai/sdk')` to use `class MockAnthropic { messages = {...} }` pattern
- **Files modified:** tests/unit/vertical-detect.test.ts
- **Commit:** aa80fc6

**2. [Rule 1 - Bug] Existing test fixtures missing ogType field**
- **Found during:** Task 2 TypeScript compile check
- **Issue:** After adding `ogType: string` to `SanitizedPage` and `ExtractedElements`, existing `makePage()` factories in tests were missing the field, causing TypeScript strict mode errors
- **Fix:** Added `ogType: ''` to `makePage()` in `analyzer.test.ts` and to `MOCK_RESULT.extractedElements` in `analyze-route.test.ts`
- **Files modified:** tests/unit/analyzer.test.ts, tests/unit/analyze-route.test.ts
- **Commit:** aa80fc6

## Known Stubs

The 4 playbook files (`playbooks/real-estate.ts`, `hospitality.ts`, `local-service.ts`, `ecommerce.ts`) are intentional stubs with basic content. Plan 06-02 will replace them with full playbooks including detailed keyword patterns, content sections, and FAQ templates. These stubs do NOT prevent this plan's goal from being achieved — they exist solely to allow TypeScript to compile while plan 06-02 fills the real content.

## Threat Surface Scan

No new network endpoints, auth paths, or file access patterns introduced. The `haikuClient` in `detect.ts` is an outbound-only AI API call with:
- Input bounded to `page.title.slice(0,100)` + `page.h1.slice(0,100)` — never full bodyText
- Errors swallowed and logged (non-fatal)
- No untrusted content passes to this call (title/h1 go through scraper sanitization before use)

This aligns with threat T-06-02 disposition: **mitigated**.

## Self-Check

```
[ -f "src/modules/vertical/types.ts" ]     → FOUND
[ -f "src/modules/vertical/detect.ts" ]    → FOUND
[ -f "src/modules/vertical/entities.ts" ]  → FOUND
[ -f "src/modules/vertical/index.ts" ]     → FOUND
[ -f "src/modules/vertical/playbooks/real-estate.ts" ]   → FOUND
[ -f "src/modules/vertical/playbooks/hospitality.ts" ]   → FOUND
[ -f "src/modules/vertical/playbooks/local-service.ts" ] → FOUND
[ -f "src/modules/vertical/playbooks/ecommerce.ts" ]     → FOUND
git log | grep "98b516f"  → FOUND
git log | grep "aa80fc6"  → FOUND
git log | grep "b6d4326"  → FOUND
npx tsc --noEmit          → PASSED (exit 0)
npx vitest run            → PASSED (89/89)
```

## Self-Check: PASSED
