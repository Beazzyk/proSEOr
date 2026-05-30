---
phase: 06-vertical-intelligence
plan: 04
type: summary
status: complete
commit: 8ff687d
---

# Plan 06-04 Summary — Source Badge UI + Unit Tests

## What was built

- **`src/components/keyword-proposals.tsx`** — Added `SOURCE_CONFIG` map with 4 entries (`gsc_direct → 'GSC'`, `gsc_semantic → 'GSC~'`, `industry_pattern → 'Industry'`, `inferred → 'AI'`). Source badge renders between intent badge and difficulty badge; shows label + confidence number. Conditionally rendered — proposals without `source` field render without badge (backward-compatible).

- **`tests/unit/vertical-detect.test.ts`** — 18 unit tests covering:
  - Tier 1 (schema.org): Apartment, Hotel, Product, LocalBusiness, full URL normalization
  - Tier 2 (URL slugs): /apartament/, /mieszkanie/, /hotel/, /sklep/
  - Tier 3 (ogType): product, product.item
  - Tier 4 (heuristics): real_estate from title keywords, hospitality from title keywords
  - Low-confidence: generic page returns confidence < 0.6 and industry 'unknown'
  - Result shape: detectedEntities defined, confidence on 0–1 scale, no throw for edge inputs

- **`tests/unit/vertical-entities.test.ts`** — 14 unit tests covering:
  - `KNOWN_CITIES` and `KNOWN_DISTRICTS` exports
  - real_estate: rooms, sqm (m²/m2 formats), city, district, propertyType
  - hospitality: city, starRating (Polish format)
  - local_service: serviceType, city
  - ecommerce: productName, price
  - unknown industry: returns empty object

## Verification

- `npx vitest run` — 89/89 passing (all 8 test files)
- `npx tsc --noEmit` — 0 errors
- `npx next build` — build succeeds
- SOURCE_CONFIG: 3 matches in keyword-proposals.tsx ✓
- p.source: 3 matches in keyword-proposals.tsx ✓
- detect tests: 18 (≥9 required) ✓
- entities tests: 14 (≥7 required) ✓
- Security: `</untrusted_content>` line 482 < `${buildIndustrySection` line 490 ✓

## Requirements addressed

VERT-01, VERT-02, VERT-03, VERT-04, VERT-05, VERT-06, VERT-07, VERT-08, VERT-09, VERT-10
