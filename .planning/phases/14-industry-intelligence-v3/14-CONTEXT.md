# Phase 14: Industry Intelligence v3 - Context

**Gathered:** 2026-06-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 14 completes vertical coverage by:
1. Implementing full playbooks for the `education` and `finance` industry stubs already present in `types.ts`
2. Adding subtype-aware branching within `local_service` so that dental clinics, salons, and plumbing services each receive distinct playbooks instead of the generic fallback

This phase does NOT add new top-level `Industry` union types — `education` and `finance` are already in `types.ts` as stubs. It also does NOT change the Phase 13 industries (healthcare, legal_service, restaurant, saas).

</domain>

<decisions>
## Implementation Decisions

### Education Playbook (D-01 — D-02)
- **D-01:** `education` covers BOTH local and online as subtypes: `local_education` (schools, language schools, private tutors — `localSeoRequired: true`, entities: `city`, `district`, `subjectArea`, `level`) and `online_education` (e-learning platforms, bootcamps — `localSeoRequired: false`, entities: `courseType`, `level`, `accreditation`).
- **D-02:** Trust signals in `EducationPlaybook` focus on accreditations and teacher qualifications: MEN certifications, pedagogical credentials, certified course status. These go in `signals.required` and `faqTemplates`.
- **D-03:** Two benchmark sets — one per subtype (`local_education` is word-count heavy with local FAQ templates; `online_education` has higher avgFaqCount around course outcomes and syllabi).

### Finance Playbook (D-04 — D-05)
- **D-04:** `finance` = local financial services: credit advisors (`doradca kredytowy`), accounting offices (`biuro rachunkowe`), tax advisors (`doradca podatkowy`), insurance agents. `localSeoRequired: true`. Entities: `city`, `district`, `serviceType` (kredyty/księgowość/podatki/ubezpieczenia).
- **D-05:** `FinancePlaybook` includes YMYL / E-E-A-T signals — Google treats finance as "Your Money or Your Life". Required content elements: KNF license numbers, professional certifications, About page with credentials, regulatory disclaimers. These appear in `signals.required` and `contentSections`.

### Local Service Subtype Dispatch (D-06 — D-07)
- **D-06:** Subtype-aware dispatch implemented as a `LOCAL_SERVICE_SUBTYPES: Record<string, IndustryPlaybook>` map inside the existing `local-service.ts` file — NOT separate files. This keeps the pattern simple and avoids proliferating playbook files for sub-industry variations.
- **D-07:** Three priority subtypes receive their own playbook constant: `dental` (trust signals, certifications, fear-reduction FAQ), `salon` (portfolio/before-after signals, photo content, services list), `plumbing` (emergency keywords, fast-response signals, 24h availability). Generic `LocalServicePlaybook` remains the fallback for all other subtypes.
- **D-08:** `loadPlaybook()` in `action-plan/index.ts` must be updated to pass `subtype` as a second argument. When a `local_service` page has a recognized subtype, the subtype-specific playbook is injected into the benchmark block instead of the generic one.

### Detection Signals (D-09 — D-11)
- **D-09:** `education` schema.org types added to `SCHEMA_INDUSTRY_MAP` in `detect.ts`: `EducationalOrganization`, `Course`, `CollegeOrUniversity` → `'education'`. Confidence: 0.90.
- **D-10:** `finance` schema.org types: `FinancialService`, `Bank`, `InsuranceAgency` → `'finance'`. Confidence: 0.90.
- **D-11:** Local service subtype detection via keyword heuristics — same pattern as Phase 13's `HEALTHCARE_KEYWORDS`. Three keyword arrays added to `detect.ts`:
  - `DENTAL_KEYWORDS`: `['dentysta', 'stomatolog', 'ortodonta', 'implant', 'wybielanie']`
  - `SALON_KEYWORDS`: `['fryzjer', 'salon piękności', 'kosmetyczka', 'manikur', 'pedicure']`
  - `PLUMBING_KEYWORDS`: `['hydraulik', 'instalacje', 'awaria wod', 'kanalizacja', 'piecyk']`
  - Subtype is set on `IndustryResult.subtype` when keywords match. Note: `Dentist` schema.org type already maps to `healthcare` — dental keyword detection only fires for `local_service` pages that were NOT classified via schema.org as healthcare.

### Entity Interfaces (D-12)
- **D-12:** Two new entity interfaces added to `types.ts` and `VerticalEntities` union:
  - `EducationEntities`: `{ city?: string; district?: string; subjectArea?: string; level?: string; accreditation?: string }`
  - `FinanceEntities`: `{ city?: string; district?: string; serviceType?: string; licenseNumber?: string }`
  - No subtype-specific entity types for local_service subtypes — `LocalServiceEntities` already has `serviceType` which carries the subtype signal.

### Test Strategy (D-13)
- **D-13:** TDD red-stub pattern from Phase 13 — Wave 1 plants failing tests, Wave 2 makes them green. Tests cover: education/finance detection via schema.org, subtype assignment for dental/salon/plumbing, loadPlaybook() returning subtype-specific playbook for local_service.

### Claude's Discretion
- URL slug patterns for education/finance — Claude chooses appropriate Polish slug patterns (e.g., `/szkola`, `/kurs`, `/bank`, `/ubezpieczenia`) following the existing pattern in `URL_SLUG_PATTERNS`.
- Benchmark numbers (avgWordCount, avgFaqCount, avgH2Count) for each new playbook — Claude researches appropriate values based on real Polish education/finance pages.
- Polish keyword lists for education/finance detection — Claude expands beyond the seed terms in this context.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase 13 implementation (primary reference)
- `.planning/phases/13-industry-intelligence-v2/13-01-PLAN.md` — Wave 1 pattern: types, playbook files, detect.ts extensions
- `.planning/phases/13-industry-intelligence-v2/13-02-PLAN.md` — Wave 2 pattern: entities, index re-exports, action-plan injection
- `.planning/phases/13-industry-intelligence-v2/13-CONTEXT.md` — Phase 13 decisions (D-01 through D-13) — locked choices that Phase 14 must not contradict

### Existing source files (must read before planning)
- `src/modules/vertical/types.ts` — IndustryPlaybook interface, VerticalEntities union, existing entity interfaces
- `src/modules/vertical/detect.ts` — SCHEMA_INDUSTRY_MAP, URL_SLUG_PATTERNS, PLAYBOOK_MAP, keyword arrays pattern
- `src/modules/vertical/entities.ts` — extractEntities() dispatcher pattern, existing extraction functions
- `src/modules/vertical/playbooks/local-service.ts` — subtypes list, benchmark block, structure to extend
- `src/modules/vertical/index.ts` — re-export pattern for entity types
- `src/modules/action-plan/index.ts` — loadPlaybook() call and benchmark injection logic

### Security
- `CLAUDE.md` §Security — all Phase 14 code follows the same injection hardening rules

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `extractCityFromText()` / `extractDistrictFromText()` in `entities.ts` — reuse directly for EducationEntities and FinanceEntities (both are local-SEO verticals)
- `loadPlaybook()` in `action-plan/index.ts` — needs second `subtype` parameter; existing call site updated
- `IndustryPlaybook` interface in `types.ts` — already has `benchmarks?` optional block; new playbooks follow the same structure

### Established Patterns
- Playbook structure: `industry`, `subtypes`, `signals.required/optional`, `keywordPatterns`, `localSeoRequired`, `contentSections`, `faqTemplates`, `benchmarks` — follow exactly
- Keyword detection: array of strings, `lowerText.includes()` scan — DENTAL_KEYWORDS follows HEALTHCARE_KEYWORDS pattern
- Schema.org → Industry: `SCHEMA_INDUSTRY_MAP` record, confidence 0.90 for schema matches
- TDD stubs: Wave 1 plants `it.todo` or failing `expect()` tests; Wave 2 makes them pass

### Integration Points
- `detect.ts`: SCHEMA_INDUSTRY_MAP (add education/finance entries) + keyword scan loop (add subtype detection for local_service after industry is confirmed)
- `entities.ts`: `extractEntities()` switch — add `case 'education':` and `case 'finance':`
- `vertical/index.ts`: add `EducationEntities` and `FinanceEntities` to re-exports
- `local-service.ts`: add `LOCAL_SERVICE_SUBTYPES` map + 3 subtype playbook constants
- `action-plan/index.ts`: `loadPlaybook(industry, subtype?)` — add subtype param

</code_context>

<specifics>
## Specific Ideas

- Subtype map preview chosen by user: `LOCAL_SERVICE_SUBTYPES: Record<string, IndustryPlaybook> = { dental: DentalPlaybook, salon: SalonPlaybook, plumbing: PlumbingPlaybook }`
- DENTAL_KEYWORDS seed: `['dentysta', 'stomatolog', 'ortodonta', 'implant', 'wybielanie']`
- SALON_KEYWORDS seed: `['fryzjer', 'salon piękności', 'kosmetyczka', 'manikur', 'pedicure']`
- PLUMBING_KEYWORDS seed: `['hydraulik', 'instalacje', 'awaria wod', 'kanalizacja', 'piecyk']`
- Finance is YMYL — playbook must surface KNF license, credentials, About page in `signals.required`

</specifics>

<deferred>
## Deferred Ideas

- Multi-language playbook support (Polish + English heuristics unification) — post-v2
- User-editable playbooks via dashboard UI — post-v2
- `auto_repair` and `cleaning` subtype playbooks — Phase 15+
- `online_education` platform-specific signals (Udemy vs Coursera vs custom LMS) — Phase 15+
- `finance` digital subtype (fintech, online loans, comparison portals) — Phase 15+

</deferred>

---

*Phase: 14-industry-intelligence-v3*
*Context gathered: 2026-06-02*
