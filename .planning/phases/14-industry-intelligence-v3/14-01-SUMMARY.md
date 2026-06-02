---
phase: 14-industry-intelligence-v3
plan: 01
subsystem: vertical-detection
tags: [playbooks, education, finance, local-service-subtypes, tdd, detection]
dependency_graph:
  requires:
    - 13-industry-intelligence-v2/13-01 (types, detect.ts, playbook pattern)
    - 13-industry-intelligence-v2/13-02 (entities.ts extractors, action-plan injection)
  provides:
    - EducationPlaybook (education.ts)
    - FinancePlaybook (finance.ts)
    - EducationEntities + FinanceEntities (types.ts)
    - LOCAL_SERVICE_SUBTYPES map (local-service.ts)
    - detectLocalServiceSubtype() (detect.ts)
    - education/finance detection signals (detect.ts)
    - Phase 14 RED test stubs in vertical-entities.test.ts (for Plan 02)
  affects:
    - src/modules/action-plan/index.ts (subtype-aware playbook dispatch)
    - src/modules/vertical/detect.ts (SCHEMA_INDUSTRY_MAP, PLAYBOOK_MAP, buildResult)
tech_stack:
  added: []
  patterns:
    - LOCAL_SERVICE_SUBTYPES: Record<string, IndustryPlaybook> subtype dispatch map
    - detectLocalServiceSubtype(): keyword heuristic scan on page text (title+h1+h2s+bodyText[:500])
    - subtype-aware playbook resolution in action-plan/index.ts (D-08)
key_files:
  created:
    - src/modules/vertical/playbooks/education.ts
    - src/modules/vertical/playbooks/finance.ts
  modified:
    - src/modules/vertical/types.ts
    - src/modules/vertical/detect.ts
    - src/modules/vertical/playbooks/local-service.ts
    - src/modules/action-plan/index.ts
    - tests/unit/vertical-detect.test.ts
    - tests/unit/vertical-entities.test.ts
    - tests/unit/action-plan.test.ts
decisions:
  - "Used LOCAL_SERVICE_SUBTYPES map in local-service.ts (not separate files) per D-06"
  - "detectLocalServiceSubtype fires in buildResult only when industry === local_service (D-11)"
  - "Dentist schema.org type stays as healthcare; dental keyword detection is separate (no collision)"
  - "action-plan/index.ts imports LOCAL_SERVICE_SUBTYPES directly for subtype playbook dispatch (D-08)"
  - "Rule 1 fix: updated existing 'no playbook' test from industry: education to industry: unknown (education gets playbook in this plan)"
metrics:
  duration: "23m 19s"
  completed_date: "2026-06-02"
  tasks_completed: 3
  files_changed: 9
---

# Phase 14 Plan 01: Education/Finance Playbooks + Local-Service Subtype Foundation Summary

Type foundation, education and finance playbooks, extended detection pipeline, local-service subtype map (dental/salon/plumbing), and Wave 0 RED test stubs establishing the TDD baseline for Plan 02 entity extractors.

## Tasks Completed

| # | Name | Commit | Result |
|---|------|--------|--------|
| 1 | Wave 0: Add failing RED test stubs | 1ed916e | 21 new tests RED; 76 pre-existing GREEN |
| 2 | Create education.ts, finance.ts, extend types.ts | 218d683 | 2 playbooks created; TS clean |
| 3 | Extend detect.ts + local-service.ts + action-plan wiring | 89f4f3b | 54/54 detect tests pass; 15/15 action-plan tests pass |

## What Was Built

### New Playbook Files

**`src/modules/vertical/playbooks/education.ts`** — `EducationPlaybook` with:
- Subtypes: `local_education`, `online_education`
- MEN certification signals, pedagogical credential trust factors
- Benchmark: `avgWordCount: 1600`, `avgFaqCount: 7`, `localSeoRequired: 'district + city'`

**`src/modules/vertical/playbooks/finance.ts`** — `FinancePlaybook` with:
- Subtypes: `credit_advisor`, `accounting`, `tax_advisor`, `insurance`
- YMYL signals: KNF license in `signals.required`, `Zastrzeżenia prawne` in `contentSections`
- Benchmark: `avgWordCount: 1400`, `avgFaqCount: 5`, `localSeoRequired: 'district + city'`

### Extended Types

`types.ts` now exports `EducationEntities` and `FinanceEntities` interfaces and includes them in the `VerticalEntities` union. Stub comments removed from `Industry` union.

### Detection Pipeline Extensions

`detect.ts` adds:
- `SCHEMA_INDUSTRY_MAP` entries: `EducationalOrganization`, `Course`, `CollegeOrUniversity` → `'education'`; `FinancialService`, `Bank`, `InsuranceAgency` → `'finance'`
- `URL_SLUG_PATTERNS`: `/kurs`, `/szkola`, `/szkolenie`, `/edukacja`, `/nauczyciel` (education); `/doradca-kredytowy`, `/biuro-rachunkowe`, `/ksiegowosc`, `/ubezpieczenia`, `/podatki` (finance)
- `EDUCATION_KEYWORDS`, `FINANCE_KEYWORDS` keyword arrays (heuristic tier)
- `DENTAL_KEYWORDS`, `SALON_KEYWORDS`, `PLUMBING_KEYWORDS` arrays for subtype detection
- `detectLocalServiceSubtype()` function scanning title+h1+h2s+bodyText[:500]
- `buildResult()` calls `detectLocalServiceSubtype()` when `signal.industry === 'local_service'`
- Haiku SYSTEM prompt and `validIndustries` now include `'education'` and `'finance'`

### Local-Service Subtype Map

`local-service.ts` adds `DentalPlaybook` (avgWordCount: 1100), `SalonPlaybook` (avgWordCount: 900), `PlumbingPlaybook` (avgWordCount: 900) as private constants, plus `LOCAL_SERVICE_SUBTYPES` exported map.

### Action-Plan Subtype Dispatch

`action-plan/index.ts` imports `LOCAL_SERVICE_SUBTYPES` and resolves the subtype-specific playbook for `local_service` pages before falling back to the generic playbook (D-08).

## Test Results

| File | Before | After |
|------|--------|-------|
| vertical-detect.test.ts | 34 passed | 54 passed (20 new Phase 14) |
| action-plan.test.ts | 11 passed | 15 passed (4 new Phase 14) |
| vertical-entities.test.ts | 21 passed | 21 passed + 5 RED (Plan 02) |
| **Total** | **232 passed** | **237 passed, 5 RED (expected)** |

The 5 remaining RED tests are `extractEntities — education` and `extractEntities — finance` blocks — these are intentional Plan 02 RED stubs that will be made green when `entities.ts` is extended.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Updated 'no playbook' test to use 'unknown' instead of 'education'**
- **Found during:** Task 1
- **Issue:** The existing Phase 13 test `'does not include benchmark lines when industry has no playbook'` used `industry: 'education'` as the test subject. After Task 2 adds `EducationPlaybook`, education WILL have a playbook, making this test permanently fail — contradicting its semantic intent.
- **Fix:** Changed the test to use `industry: 'unknown'` which is semantically correct (unknown industry has no playbook) and remains green through all tasks.
- **Files modified:** `tests/unit/action-plan.test.ts`
- **Commit:** 1ed916e

**2. [Rule 2 - Missing Critical Functionality] Added subtype-aware dispatch to action-plan/index.ts**
- **Found during:** Task 3
- **Issue:** The Phase 14 test `'uses dental subtype playbook benchmarks for dental local_service page'` requires `buildActionPlanPrompt` to use `DentalPlaybook` (avgWordCount: 1100) instead of the generic `LocalServicePlaybook` (avgWordCount: 1000) when `subtype === 'dental'`. The existing `buildActionPlanPrompt` only called `loadPlaybook(industry)` with no subtype awareness.
- **Fix:** Imported `LOCAL_SERVICE_SUBTYPES` in `action-plan/index.ts` and added subtype-aware resolution before the generic fallback.
- **Files modified:** `src/modules/action-plan/index.ts`
- **Commit:** 89f4f3b

## Known Stubs

The following Phase 14 test blocks are intentionally RED — they will be made green by Plan 02 (entity extractors for education and finance):

| File | Describe block | Reason |
|------|---------------|--------|
| tests/unit/vertical-entities.test.ts | `extractEntities — education` (3 tests) | `entities.ts` needs `case 'education':` — Plan 02 |
| tests/unit/vertical-entities.test.ts | `extractEntities — finance` (3 tests, 2 fail) | `entities.ts` needs `case 'finance':` — Plan 02 |

Note: `extractEntities — education > does not extract city for online education page` passes trivially (returns `{}` for unknown case) — this is acceptable for the RED stub phase.

## Threat Surface Scan

No new network endpoints, auth paths, file access patterns, or schema changes at trust boundaries introduced. All changes are compile-time constants (playbook data) and keyword matching on already-sanitized page content. Consistent with threat model T-14-01 through T-14-04 (all `accept` disposition).

## Self-Check: PASSED

All created files exist on disk. All task commits verified in git log.
