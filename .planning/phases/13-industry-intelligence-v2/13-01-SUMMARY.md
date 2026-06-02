---
phase: 13-industry-intelligence-v2
plan: 01
subsystem: vertical-module
tags: [vertical, detection, playbooks, typescript, tdd]
dependency_graph:
  requires: []
  provides:
    - healthcare/legal_service/restaurant/saas Industry types
    - 4 new IndustryPlaybook constants with benchmarks
    - Extended SCHEMA_INDUSTRY_MAP with 14 new entries
    - Extended URL_SLUG_PATTERNS with 4 new industry patterns
    - Extended PLAYBOOK_MAP with 4 new industries
    - Extended Haiku prompt with 4 new valid classifications
    - Wave 0 failing test stubs for Plan 02 entity extraction + benchmark injection
  affects:
    - src/modules/vertical/detect.ts
    - src/modules/vertical/types.ts
    - src/modules/vertical/playbooks/*
    - tests/unit/vertical-detect.test.ts
    - tests/unit/vertical-entities.test.ts
    - tests/unit/action-plan.test.ts
tech_stack:
  added: []
  patterns:
    - IndustryPlaybook with optional benchmarks? field
    - SCHEMA_INDUSTRY_MAP reclassification (restaurant/legal_service promoted from local_service)
    - Keyword heuristic arrays per industry (Polish + English bilingual)
key_files:
  created:
    - src/modules/vertical/playbooks/healthcare.ts
    - src/modules/vertical/playbooks/legal-service.ts
    - src/modules/vertical/playbooks/restaurant.ts
    - src/modules/vertical/playbooks/saas.ts
  modified:
    - src/modules/vertical/types.ts
    - src/modules/vertical/detect.ts
    - src/modules/vertical/playbooks/local-service.ts
    - tests/unit/vertical-detect.test.ts
    - tests/unit/vertical-entities.test.ts
    - tests/unit/action-plan.test.ts
decisions:
  - "D-02 applied: restaurant and legal promoted from local_service subtypes to first-class Industry types; local-service.ts subtypes cleaned atomically"
  - "LOCAL_KEYWORDS array updated to remove restauracja/prawnik terms now covered by dedicated HEALTHCARE_KEYWORDS/LEGAL_KEYWORDS/RESTAURANT_KEYWORDS arrays to prevent false local_service matches"
  - "SaasPlaybook.localSeoRequired = false (boolean) at playbook level, benchmarks.localSeoRequired = false (boolean) at benchmarks level — consistent with non-local nature of SaaS"
  - "Wave 0 stubs added for entity extraction and benchmark injection — these are red tests intentionally deferred to Plan 02"
metrics:
  duration: 8 minutes
  completed_date: "2026-06-02"
  tasks_completed: 3
  tasks_total: 3
  files_created: 4
  files_modified: 7
---

# Phase 13 Plan 01: Type Foundation, Playbooks, and Detection Extension Summary

4 new first-class industry types (healthcare, legal_service, restaurant, saas) established with TypeScript playbooks containing benchmark data, SCHEMA_INDUSTRY_MAP reclassification breaking the restaurant/legal dual-classification from local_service, and Wave 0 failing test stubs for entity extraction and benchmark injection.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Wave 0 failing test stubs | `2f54141` | tests/unit/vertical-detect.test.ts, tests/unit/vertical-entities.test.ts, tests/unit/action-plan.test.ts |
| 2 | Extend types.ts and create 4 playbook files | `86caf1c` | src/modules/vertical/types.ts, src/modules/vertical/playbooks/local-service.ts, 4 new playbooks |
| 3 | Extend detect.ts — SCHEMA_INDUSTRY_MAP, URL slugs, keywords, PLAYBOOK_MAP, Haiku prompt | `39c8fa8` | src/modules/vertical/detect.ts |

## What Was Built

### Type Foundation (types.ts)
- `Industry` union extended with `'legal_service'` and `'restaurant'` as first-class members
- `education` and `finance` stub comments updated to `// stub — no playbook in Phase 13`
- `IndustryPlaybook` interface gains optional `benchmarks?` field with `{ avgWordCount, avgFaqCount, avgH2Count, localSeoRequired: string | false }`
- 4 new entity interfaces added: `HealthcareEntities`, `LegalServiceEntities`, `RestaurantEntities`, `SaasEntities`
- `VerticalEntities` union updated to include all 4 new interfaces

### New Playbooks
| Playbook | Benchmarks | localSeoRequired |
|----------|------------|-----------------|
| HealthcarePlaybook | avgWordCount: 1400, avgFaqCount: 6, avgH2Count: 5 | `'district + city'` |
| LegalServicePlaybook | avgWordCount: 1200, avgFaqCount: 5, avgH2Count: 4 | `'district + city'` |
| RestaurantPlaybook | avgWordCount: 800, avgFaqCount: 4, avgH2Count: 3 | `'city only'` |
| SaasPlaybook | avgWordCount: 2000, avgFaqCount: 8, avgH2Count: 7 | `false` |

### Detection Pipeline (detect.ts)
- `SCHEMA_INDUSTRY_MAP`: 14 new entries covering healthcare (MedicalClinic, Physician, Hospital, Dentist, MedicalBusiness), legal_service (LegalService, Attorney, Notary), restaurant (Restaurant, FoodEstablishment, CafeOrCoffeeShop, FastFoodRestaurant), saas (SoftwareApplication, WebApplication)
- Breaking change: `Restaurant: 'local_service'` → `Restaurant: 'restaurant'`; `LegalService: 'local_service'` → `LegalService: 'legal_service'`; `MedicalBusiness: 'local_service'` → `MedicalBusiness: 'healthcare'`
- `URL_SLUG_PATTERNS`: 4 new entries (healthcare: /klinika|/gabinet-lekarski|/przychodnia; legal: /kancelaria|/prawnik|/adwokat; restaurant: /restauracja|/menu|/rezerwacja-stolika; saas: /pricing|/features|/integrations)
- 4 new keyword arrays (HEALTHCARE_KEYWORDS, LEGAL_KEYWORDS, RESTAURANT_KEYWORDS, SAAS_KEYWORDS) with Polish + English bilingual terms
- `PLAYBOOK_MAP` extended with 4 new entries
- Haiku fallback prompt and `validIndustries` list extended with all 4 new industry names

### Test Coverage
- 40 vertical-detect tests pass (20 existing + 20 new Phase 13 detection tests)
- 9 Wave 0 stubs in vertical-entities.test.ts and action-plan.test.ts remain red — intentionally deferred to Plan 02

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Updated LOCAL_KEYWORDS to prevent false local_service matches**
- **Found during:** Task 3
- **Issue:** The existing `LOCAL_KEYWORDS` array contained `'restauracja'`, `'klinika'`, `'dentysta'`, and `'prawnik'`. With dedicated HEALTHCARE_KEYWORDS, LEGAL_KEYWORDS, and RESTAURANT_KEYWORDS now in the keyword heuristic pipeline, these terms would have caused pages to match both local_service AND the new industry in the heuristic tier, with the winner determined by keyword count. Pages like clinics or law firms would continue matching as `local_service` if they scored fewer than 2 keywords from the new arrays.
- **Fix:** Removed `'restauracja'`, `'klinika'`, `'dentysta'`, `'prawnik'` from `LOCAL_KEYWORDS` and replaced with generic local service terms (`'hydraulik'`, `'elektryk'`, `'malarz'`) to keep the array representative of true generic local services
- **Files modified:** src/modules/vertical/detect.ts (LOCAL_KEYWORDS line)
- **Commit:** `39c8fa8`

## Test Results

| Suite | Tests Passing | Notes |
|-------|--------------|-------|
| vertical-detect.test.ts | 40/40 | All 20 new Phase 13 detection tests pass |
| vertical-entities.test.ts | 20/29 | 9 new Phase 13 stubs fail (Plan 02 scope) |
| action-plan.test.ts | 9/12 | 3 new benchmark injection stubs fail (Plan 02 scope) |

## Requirements Fulfilled

| ID | Description | Status |
|----|-------------|--------|
| VERT-11 | System detects healthcare industry from schema.org types and URL patterns | Partial — detection done; entity extraction deferred to Plan 02 |
| VERT-12 | System detects legal_service industry (promoted from local_service) | Partial — detection done; entity extraction deferred to Plan 02 |
| VERT-13 | System detects restaurant industry (promoted from local_service) | Partial — detection done; entity extraction deferred to Plan 02 |
| VERT-14 | System detects saas industry with no local SEO requirement | Partial — detection done; entity extraction deferred to Plan 02 |

## Self-Check: PASSED

```
[ -f "src/modules/vertical/playbooks/healthcare.ts" ] → FOUND
[ -f "src/modules/vertical/playbooks/legal-service.ts" ] → FOUND
[ -f "src/modules/vertical/playbooks/restaurant.ts" ] → FOUND
[ -f "src/modules/vertical/playbooks/saas.ts" ] → FOUND
git log --oneline | grep 2f54141 → FOUND: test(13-01): add failing Wave 0 stubs
git log --oneline | grep 86caf1c → FOUND: feat(13-01): extend types.ts and create 4 new industry playbooks
git log --oneline | grep 39c8fa8 → FOUND: feat(13-01): extend detect.ts with 4 new industry detection signals
npx tsc --noEmit → exit 0 (no errors)
npx vitest run tests/unit/vertical-detect.test.ts → 40/40 pass
```
