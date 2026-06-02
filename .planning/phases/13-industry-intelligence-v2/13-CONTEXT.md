# Phase 13: Industry Intelligence v2 — Context

**Gathered:** 2026-06-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Expand the vertical module beyond the 4 existing industries (real_estate, hospitality, local_service, ecommerce) by adding 4 new first-class industry types: `healthcare`, `legal_service`, `restaurant`, `saas`. Each gets a full TypeScript playbook with industry-specific keyword patterns, entity extraction, content sections, and FAQ templates.

Secondary goal: enrich the AI Action Plan and detection pipeline with benchmark data per industry (typical word counts, required content elements, local SEO signals).

This phase does NOT change the external API contract. Detection pipeline and playbook loader extend naturally from Phase 6's architecture. No new DB columns or API routes needed.

**Module change:**
```
Before: 4 playbooks (real_estate, hospitality, local_service, ecommerce)
After:  8 playbooks (+ healthcare, legal_service, restaurant, saas)
        4 stubs kept (education, finance — no playbooks, just type union entries)
```

</domain>

<decisions>
## Implementation Decisions

### Industry taxonomy (LOCKED)

- **D-01:** 4 new top-level `Industry` union types added to `types.ts`: `'healthcare'`, `'legal_service'`, `'restaurant'`, `'saas'`
- **D-02:** `restaurant` and `legal` are **promoted** from `local_service` subtypes to first-class Industry types. `local-service.ts` subtypes list must remove these two entries to avoid dual classification.
- **D-03:** ROADMAP wins over existing stubs: build `healthcare`, `legal_service`, `restaurant`, `saas` — NOT `education` or `finance`
- **D-04:** `education` and `finance` remain in the `Industry` union as stubs (no playbooks). Comments updated: `// stub — no playbook in Phase 13`
- **D-05:** 4 new playbook files added:
  - `src/modules/vertical/playbooks/healthcare.ts`
  - `src/modules/vertical/playbooks/legal-service.ts`
  - `src/modules/vertical/playbooks/restaurant.ts`
  - `src/modules/vertical/playbooks/saas.ts`

### Detection pipeline updates (LOCKED)

- **D-06:** `SCHEMA_INDUSTRY_MAP` in `detect.ts` extended with new schema.org types:
  - `MedicalClinic`, `Physician`, `Hospital`, `Dentist` → `healthcare`
  - `LegalService`, `Attorney`, `Notary` → `legal_service`
  - `Restaurant`, `FoodEstablishment`, `CafeOrCoffeeShop`, `FastFoodRestaurant` → `restaurant` (previously mapped to `local_service`)
  - `SoftwareApplication`, `WebApplication` → `saas`
- **D-07:** `URL_SLUG_PATTERNS` extended with new patterns for healthcare (`/klinika`, `/gabinet-lekarski`, `/przychodnia`), legal (`/kancelaria`, `/prawnik`, `/adwokat`), restaurant (`/restauracja`, `/menu`, `/rezerwacja-stolika`), saas (`/pricing`, `/features`, `/integrations`)
- **D-08:** Keyword heuristic dictionaries added for 4 new industries
- **D-09:** Haiku fallback prompt extended: valid responses include `healthcare`, `legal_service`, `restaurant`, `saas`
- **D-10:** `PLAYBOOK_MAP` in `detect.ts` extended with all 4 new playbooks

### Benchmark data shape (Claude's Discretion)

The ROADMAP requires "industry-specific ranking benchmarks." The `IndustryPlaybook` interface gains a new optional field:

```typescript
benchmarks?: {
  avgWordCount: number;      // typical body word count for top-ranking pages
  avgFaqCount: number;       // typical FAQ Q&A count
  avgH2Count: number;        // typical H2 section count
  localSeoRequired: string;  // what local entity is critical (e.g., "district + city" or "city only")
}
```

Claude may adjust field names and add/remove fields based on what's actually meaningful per industry (e.g., for SaaS, avgFaqCount matters less than integration count signals). The interface extension is additive and optional.

### Benchmark data in Action Plan (Claude's Discretion)

Benchmark data flows into the Action Plan prompt as a new line in the "Industry Context" section already built in Phase 6:

```
Industry benchmarks (what top-ranking pages in this vertical typically have):
- Typical word count: 1200–1800 words
- FAQ section: 5–8 questions
- Required elements: certifications, patient reviews (schema.org Review), opening hours
```

No new UI panel. The enriched prompt lets Claude reference benchmarks in action rationale without requiring frontend changes.

### Entity extraction (Claude's Discretion)

Each new industry gets a typed entity interface added to `types.ts` and a corresponding extraction case in `entities.ts`. Reasonable fields:

- `HealthcareEntities`: `{ city, district, specialization, doctorName, clinicName, certifications }`
- `LegalServiceEntities`: `{ city, district, practiceArea, firmName, attorneyName }`
- `RestaurantEntities`: `{ city, district, cuisineType, restaurantName, priceRange, openingHours }`
- `SaasEntities`: `{ productName, pricingModel, integrationCount, targetAudience }`

`VerticalEntities` union type updated to include all 4 new entity interfaces.

### Claude's Discretion

- Exact keyword heuristic word lists for each new industry (Polish + English terms)
- Number of FAQ templates per playbook (target: 4–6)
- Specific schema.org subtypes to add beyond the ones listed in D-06
- Confidence thresholds for new industries (±5 from standard 0.60–0.95 scale)
- Benchmark numeric values (word counts, FAQ counts) — should reflect realistic SEO benchmarks for each vertical

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Vertical module (extending this phase)
- `src/modules/vertical/types.ts` — Industry union, IndustryPlaybook interface, VerticalEntities union (extend here)
- `src/modules/vertical/detect.ts` — SCHEMA_INDUSTRY_MAP, URL_SLUG_PATTERNS, PLAYBOOK_MAP, keyword keyword lists, classifyByHaiku prompt (all extend here)
- `src/modules/vertical/entities.ts` — entity extraction logic per industry (extend here)
- `src/modules/vertical/index.ts` — public exports (update to re-export new playbooks if needed)

### Existing playbooks (pattern to follow exactly)
- `src/modules/vertical/playbooks/real-estate.ts` — canonical playbook structure
- `src/modules/vertical/playbooks/local-service.ts` — NOTE: remove 'restaurant' and 'legal' from subtypes[] when Phase 13 promotes them

### Action Plan prompt (benchmark enrichment target)
- `src/modules/action-plan/index.ts` — buildActionPlanPrompt() — Industry Context section is the injection point

### Security rules (non-negotiable)
- `CLAUDE.md` — Industry context is safe to place in SYSTEM role (not untrusted_content)

### Phase 6 decisions (carried forward)
- `.planning/phases/06-vertical-intelligence/06-CONTEXT.md` — full taxonomy and pipeline decisions still valid

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `IndustryPlaybook` interface — all 4 new playbooks implement this interface (+ optional `benchmarks?` field)
- `extractEntities()` in `entities.ts` — extend the switch/industry dispatch with 4 new cases
- `detectIndustry()` flow — no structural change, only data map extensions

### Established Patterns
- Playbooks are pure TypeScript constant exports — no async, no imports except types
- `classifyByHaiku()` prompt is a simple string — just add the 4 new valid words to the list
- `PLAYBOOK_MAP` is a `Partial<Record<Industry, IndustryPlaybook>>` — adding entries is trivial

### Integration Points
- `detect.ts` imports all playbooks and populates PLAYBOOK_MAP — 4 new imports needed
- `entities.ts` switch statement dispatches on `industry` string — 4 new cases
- `buildActionPlanPrompt()` already receives `IndustryResult` — pass `playbook.benchmarks` into the prompt string

</code_context>

<specifics>
## Specific Ideas

- Restaurant promotion from `local_service` subtype to first-class type is a meaningful SEO distinction: cuisine type, OpeningHours schema, reservation keywords, and menu structure are restaurant-specific signals that don't fit the generic local_service playbook
- Legal service pages in Poland typically require: attorney accreditation numbers, bar association membership, practice area specificity — different from generic local_service patterns
- SaaS pages almost never need local SEO (localSeoRequired: false) — sharp contrast to all other new industries

</specifics>

<deferred>
## Deferred Ideas

- `education` and `finance` full playbooks — stubs kept, build in Phase 14+
- Subtype-aware playbook branching within `local_service` (dental vs plumbing vs salon) — still under local_service umbrella, could be Phase 14
- Multi-language playbook support (currently Polish + English heuristics mixed) — post-v2
- User-editable playbooks via dashboard UI — post-v2

</deferred>

---

*Phase: 13-industry-intelligence-v2*
*Context gathered: 2026-06-02*
