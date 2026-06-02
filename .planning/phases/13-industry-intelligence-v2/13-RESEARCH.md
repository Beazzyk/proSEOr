# Phase 13: Industry Intelligence v2 — Research

**Researched:** 2026-06-02
**Domain:** TypeScript vertical module extension — playbooks, detection pipeline, entity extraction
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** 4 new top-level `Industry` union types added to `types.ts`: `'healthcare'`, `'legal_service'`, `'restaurant'`, `'saas'`
- **D-02:** `restaurant` and `legal` are promoted from `local_service` subtypes to first-class Industry types. `local-service.ts` subtypes list must remove these two entries to avoid dual classification.
- **D-03:** Build `healthcare`, `legal_service`, `restaurant`, `saas` — NOT `education` or `finance`
- **D-04:** `education` and `finance` remain in the `Industry` union as stubs (no playbooks). Comments updated: `// stub — no playbook in Phase 13`
- **D-05:** 4 new playbook files: `src/modules/vertical/playbooks/healthcare.ts`, `legal-service.ts`, `restaurant.ts`, `saas.ts`
- **D-06:** `SCHEMA_INDUSTRY_MAP` in `detect.ts` extended with new schema.org types:
  - `MedicalClinic`, `Physician`, `Hospital`, `Dentist` → `healthcare`
  - `LegalService`, `Attorney`, `Notary` → `legal_service`
  - `Restaurant`, `FoodEstablishment`, `CafeOrCoffeeShop`, `FastFoodRestaurant` → `restaurant`
  - `SoftwareApplication`, `WebApplication` → `saas`
- **D-07:** `URL_SLUG_PATTERNS` extended for healthcare (`/klinika`, `/gabinet-lekarski`, `/przychodnia`), legal (`/kancelaria`, `/prawnik`, `/adwokat`), restaurant (`/restauracja`, `/menu`, `/rezerwacja-stolika`), saas (`/pricing`, `/features`, `/integrations`)
- **D-08:** Keyword heuristic dictionaries added for 4 new industries
- **D-09:** Haiku fallback prompt extended: valid responses include `healthcare`, `legal_service`, `restaurant`, `saas`
- **D-10:** `PLAYBOOK_MAP` in `detect.ts` extended with all 4 new playbooks

### Claude's Discretion

- Exact keyword heuristic word lists for each new industry (Polish + English terms)
- Number of FAQ templates per playbook (target: 4–6)
- Specific schema.org subtypes to add beyond the ones listed in D-06
- Confidence thresholds for new industries (±5 from standard 0.60–0.95 scale)
- Benchmark numeric values (word counts, FAQ counts) — should reflect realistic SEO benchmarks for each vertical
- Exact field names for `benchmarks?` optional object on `IndustryPlaybook`
- Whether to add/remove fields from `benchmarks?` per industry characteristics (e.g., SaaS has no local SEO requirement)
- Exact field names and structure for 4 new entity interfaces

### Deferred Ideas (OUT OF SCOPE)

- `education` and `finance` full playbooks — stubs kept, build in Phase 14+
- Subtype-aware playbook branching within `local_service` (dental vs plumbing vs salon) — Phase 14
- Multi-language playbook support (currently Polish + English heuristics mixed) — post-v2
- User-editable playbooks via dashboard UI — post-v2

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| VERT-11 | System detects and handles `healthcare` industry with appropriate playbook (clinic keywords, trust signals, local SEO patterns) | Healthcare playbook design, `MedicalClinic`/`Physician`/`Hospital`/`Dentist` schema.org types, Polish healthcare URL slug patterns |
| VERT-12 | System detects and handles `legal` industry with appropriate playbook (practice area keywords, local bar association signals, trust elements) | Legal playbook design, `LegalService`/`Attorney`/`Notary` schema.org types, Polish legal URL slug patterns, `legal_service` type promotion from local_service |
| VERT-13 | System detects and handles `restaurant` industry with appropriate playbook (menu keywords, location signals, reservation and review schema) | Restaurant playbook design, `Restaurant`/`FoodEstablishment` schema.org types, `restaurant` type promotion from local_service subtype |
| VERT-14 | System detects and handles `saas` industry with appropriate playbook (feature keywords, comparison intent, trial/demo CTAs) | SaaS playbook design, `SoftwareApplication`/`WebApplication` schema.org types, no local SEO requirement, English-dominant keyword heuristics |

</phase_requirements>

---

## Summary

Phase 13 is a pure module-extension phase. The vertical module (`src/modules/vertical/`) already has a stable, well-tested architecture from Phase 6. This phase follows the established extension points without structural change: add 4 new playbook files, extend 5 data maps in `detect.ts`, add 4 entity extraction functions in `entities.ts`, add 4 entity interfaces to `types.ts`, and inject benchmark data into the `buildActionPlanPrompt()` Industry Context section.

The highest risk area is the `restaurant` and `legal_service` promotion from `local_service` subtypes to first-class industry types. This is a breaking change for any page that was previously classified as `local_service` via schema.org `Restaurant` or `LegalService` types. The schema map in `detect.ts` currently maps `Restaurant: 'local_service'` and `LegalService: 'local_service'` — these must be updated to point to the new types. The `local-service.ts` playbook must also remove `'restaurant'` and `'legal'` from its `subtypes` array.

The benchmark enrichment into `buildActionPlanPrompt()` is a safe, additive change. The Industry Context section (lines 123–126 of `action-plan/index.ts`) already exists as a placeholder string; benchmark data is system-computed (not scraped), so it belongs outside the `<untrusted_content>` fence — no security concern.

**Primary recommendation:** Implement in a single wave. All changes are in one module (`vertical/`) plus one prompt function (`action-plan/`). The new tests closely mirror the existing 32 vertical tests in structure.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Industry detection (schema, URL, heuristics, Haiku) | Backend module (`vertical/detect.ts`) | — | Detection is server-side classification, no UI concern |
| Playbook data store | Backend module (`vertical/playbooks/*.ts`) | — | Pure TypeScript constants, no async, no IO |
| Entity extraction | Backend module (`vertical/entities.ts`) | — | Regex/dict lookup on already-scraped text |
| Benchmark data in Action Plan prompt | Backend module (`action-plan/index.ts`) | — | `buildActionPlanPrompt()` composes the user message; benchmarks are system-computed, safe outside untrusted fence |
| New type definitions | Backend shared types (`vertical/types.ts`) | — | Consumed by all vertical sub-modules and `analysis/types.ts` |
| Public re-exports | Backend index (`vertical/index.ts`) | — | New entity types need re-export for consumers |

---

## Standard Stack

### Core (no new dependencies required)

All implementation is pure TypeScript with zero new npm packages. The existing `@anthropic-ai/sdk` Haiku client in `detect.ts` covers the fallback classifier extension. [VERIFIED: codebase grep]

| Component | Current Version | Purpose | Note |
|-----------|----------------|---------|------|
| TypeScript | 5.x strict | All module code | No change |
| Vitest | ^4.1.4 | Unit test runner | Already configured for `tests/unit/` |
| `@anthropic-ai/sdk` | ^0.90.0 | Haiku fallback in `detect.ts` | Haiku model string already defined as `claude-haiku-4-5-20251001` |

**No `npm install` step required for this phase.**

---

## Architecture Patterns

### System Architecture Diagram

```
SanitizedPage (from scraper)
        │
        ▼
detectIndustry()  [detect.ts]
  ├─ Tier 1: SCHEMA_INDUSTRY_MAP lookup ──────────────────────────► industry: healthcare / legal_service / restaurant / saas (conf 0.95)
  │    (MedicalClinic, Physician, Hospital, Dentist,
  │     LegalService, Attorney, Notary,
  │     Restaurant, FoodEstablishment, CafeOrCoffeeShop, FastFoodRestaurant,
  │     SoftwareApplication, WebApplication)
  ├─ Tier 2: URL_SLUG_PATTERNS regex ──────────────────────────────► industry match (conf 0.90)
  │    (/klinika, /gabinet-lekarski, /przychodnia
  │     /kancelaria, /prawnik, /adwokat
  │     /restauracja, /menu, /rezerwacja-stolika
  │     /pricing, /features, /integrations)
  ├─ Tier 3: OG type (unchanged, ecommerce only)
  ├─ Tier 4: keyword heuristic dicts ──────────────────────────────► industry match (conf 0.60–0.85)
  │    (HEALTHCARE_KEYWORDS, LEGAL_KEYWORDS, RESTAURANT_KEYWORDS, SAAS_KEYWORDS)
  └─ Tier 5: Claude Haiku (extended valid response list)
        │
        ▼ IndustryResult { industry, confidence, detectedEntities, location }
        │
        ├─► extractEntities()  [entities.ts]
        │     ├─ 'healthcare'  → extractHealthcareEntities()
        │     ├─ 'legal_service' → extractLegalServiceEntities()
        │     ├─ 'restaurant'  → extractRestaurantEntities()
        │     └─ 'saas'        → extractSaasEntities()
        │
        └─► loadPlaybook()  [detect.ts → PLAYBOOK_MAP]
              ├─ 'healthcare'    → HealthcarePlaybook
              ├─ 'legal_service' → LegalServicePlaybook
              ├─ 'restaurant'    → RestaurantPlaybook
              └─ 'saas'          → SaasPlaybook
                    │
                    ▼ playbook.benchmarks (optional)
                    │
                    └─► buildActionPlanPrompt()  [action-plan/index.ts]
                          "## Industry: healthcare (confidence: 0.95)"
                          "Industry benchmarks: avg 1400 words, 6 FAQ, ..."
                          (outside <untrusted_content> fence — safe)
```

### Recommended Project Structure

```
src/modules/vertical/
├── types.ts                          # ADD: healthcare/legal_service/restaurant/saas entity interfaces + union update
│                                     # ADD: benchmarks? optional field on IndustryPlaybook
│                                     # ADD: 4 new Industry union members (restaurant, legal_service already stubbed partially)
├── detect.ts                         # EXTEND: SCHEMA_INDUSTRY_MAP, URL_SLUG_PATTERNS, keyword dicts, PLAYBOOK_MAP, Haiku prompt
├── entities.ts                       # EXTEND: 4 new extract*Entities() functions + switch cases
├── index.ts                          # EXTEND: re-export 4 new entity interfaces
└── playbooks/
    ├── real-estate.ts                # UNCHANGED
    ├── hospitality.ts                # UNCHANGED
    ├── local-service.ts              # MODIFY: remove 'restaurant' and 'legal' from subtypes[]
    ├── ecommerce.ts                  # UNCHANGED
    ├── healthcare.ts                 # NEW
    ├── legal-service.ts              # NEW
    ├── restaurant.ts                 # NEW
    └── saas.ts                       # NEW
src/modules/action-plan/
└── index.ts                          # MODIFY: buildActionPlanPrompt() — add benchmark lines after industry line
```

### Pattern 1: Playbook File Structure (canonical from real-estate.ts)

Every playbook is a single named export of a const satisfying `IndustryPlaybook`. No async, no imports except the type.

```typescript
// Source: src/modules/vertical/playbooks/real-estate.ts [VERIFIED: codebase read]
import type { IndustryPlaybook } from '../types';

export const HealthcarePlaybook: IndustryPlaybook = {
  industry: 'healthcare',
  subtypes: ['clinic', 'dental', 'specialist', 'hospital', 'pharmacy'],
  signals: {
    required: ['city', 'specialization'],
    optional: ['district', 'doctorName', 'clinicName', 'certifications'],
  },
  keywordPatterns: [
    '{specialization} {city}',
    'klinika {specialization} {city}',
    'lekarz {specialization} {district} {city}',
    'gabinet {specialization} {city}',
    '{specialization} prywatny {city}',
    '{specialization} opinie {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Specjalizacje i zakres usług',
    'Zespół specjalistów',
    'Lokalizacja i godziny przyjęć',
    'Certyfikaty i akredytacje',
    'Opinie pacjentów',
  ],
  faqTemplates: [
    'Gdzie znaleźć dobrego {specialization} w {city}?',
    'Ile kosztuje wizyta u {specialization} prywatnie?',
    'Czy przyjmujecie pacjentów bez skierowania?',
    'Jak umówić wizytę w klinice {clinicName}?',
    'Czy lekarz przyjmuje na NFZ?',
  ],
  benchmarks: {
    avgWordCount: 1400,
    avgFaqCount: 6,
    avgH2Count: 5,
    localSeoRequired: 'district + city',
  },
};
```

### Pattern 2: SCHEMA_INDUSTRY_MAP Extension

```typescript
// Source: src/modules/vertical/detect.ts [VERIFIED: codebase read]
// Existing entries preserved; only new entries shown:
const SCHEMA_INDUSTRY_MAP: Record<string, Industry> = {
  // ... existing entries ...

  // Healthcare (D-06)
  MedicalClinic: 'healthcare',
  Physician: 'healthcare',
  Hospital: 'healthcare',
  Dentist: 'healthcare',
  // Legal (D-06) — replaces existing LegalService: 'local_service'
  LegalService: 'legal_service',   // WAS: 'local_service' — BREAKING CHANGE
  Attorney: 'legal_service',
  Notary: 'legal_service',
  // Restaurant (D-06) — replaces existing Restaurant: 'local_service'
  Restaurant: 'restaurant',        // WAS: 'local_service' — BREAKING CHANGE
  FoodEstablishment: 'restaurant',
  CafeOrCoffeeShop: 'restaurant',
  FastFoodRestaurant: 'restaurant',
  // SaaS (D-06)
  SoftwareApplication: 'saas',
  WebApplication: 'saas',
};
```

### Pattern 3: Entity Extraction Switch Extension

```typescript
// Source: src/modules/vertical/entities.ts [VERIFIED: codebase read]
export function extractEntities(page: SanitizedPage, industry: Industry): VerticalEntities {
  const text = `${page.title ?? ''} ${page.h1 ?? ''} ${(page.h2s ?? []).join(' ')} ${(page.bodyText ?? '').slice(0, 2000)}`;

  switch (industry) {
    case 'real_estate':     return extractRealEstateEntities(text, page.url);
    case 'hospitality':     return extractHospitalityEntities(text);
    case 'local_service':   return extractLocalServiceEntities(text);
    case 'ecommerce':       return extractEcommerceEntities(text, page.structuredDataTypes);
    // NEW in Phase 13:
    case 'healthcare':      return extractHealthcareEntities(text);
    case 'legal_service':   return extractLegalServiceEntities(text);
    case 'restaurant':      return extractRestaurantEntities(text);
    case 'saas':            return extractSaasEntities(text);
    default:                return {};
  }
}
```

### Pattern 4: Benchmark Injection into buildActionPlanPrompt()

```typescript
// Source: src/modules/action-plan/index.ts lines 122–126 [VERIFIED: codebase read]
// Existing industry context block — injection point is AFTER the industry line:
if (result.industryResult && result.industryResult.industry !== 'unknown') {
  lines.push(`## Industry: ${result.industryResult.industry} (confidence: ${result.industryResult.confidence.toFixed(2)})`);

  // NEW: inject benchmark data if playbook has it
  const playbook = loadPlaybook(result.industryResult.industry);
  if (playbook?.benchmarks) {
    const b = playbook.benchmarks;
    lines.push('Industry benchmarks (what top-ranking pages in this vertical typically have):');
    lines.push(`- Typical word count: ${b.avgWordCount} words`);
    lines.push(`- FAQ section: ${b.avgFaqCount} questions`);
    lines.push(`- Typical H2 count: ${b.avgH2Count} sections`);
    if (b.localSeoRequired) {
      lines.push(`- Local SEO focus: ${b.localSeoRequired}`);
    }
  }
  lines.push('');
}
```

Note: `loadPlaybook` is already exported from `detect.ts`. The `action-plan/index.ts` file must import it. Check for circular dependencies: `action-plan` → `vertical/detect` → `@anthropic-ai/sdk`. This is safe — `action-plan` already imports `@anthropic-ai/sdk` directly; the dependency chain does not loop back.

### Pattern 5: Haiku Prompt Extension

```typescript
// Source: src/modules/vertical/detect.ts lines 181–189 [VERIFIED: codebase read]
// BEFORE:
const validIndustries: Industry[] = ['real_estate', 'hospitality', 'local_service', 'ecommerce', 'unknown'];

// AFTER:
const validIndustries: Industry[] = [
  'real_estate', 'hospitality', 'local_service', 'ecommerce',
  'healthcare', 'legal_service', 'restaurant', 'saas',
  'unknown',
];

// Also update the prompt string:
const prompt = `Classify in one word: real_estate, hospitality, local_service, ecommerce, healthcare, legal_service, restaurant, saas, or unknown. Title: ${(page.title ?? '').slice(0, 100)} H1: ${(page.h1 ?? '').slice(0, 100)}`;
```

### Pattern 6: IndustryPlaybook Interface Extension

```typescript
// Source: src/modules/vertical/types.ts lines 67–78 [VERIFIED: codebase read]
export interface IndustryPlaybook {
  industry: Industry;
  subtypes: string[];
  signals: {
    required: string[];
    optional: string[];
  };
  keywordPatterns: string[];
  localSeoRequired: boolean;
  contentSections: string[];
  faqTemplates: string[];
  // NEW in Phase 13 (optional — existing playbooks unchanged):
  benchmarks?: {
    avgWordCount: number;
    avgFaqCount: number;
    avgH2Count: number;
    localSeoRequired: string | false; // 'district + city' | 'city only' | false
  };
}
```

Note: Using `string | false` rather than `string` for `benchmarks.localSeoRequired` distinguishes "no local SEO needed" (SaaS) from "city only" (restaurant) from "district + city" (healthcare, legal). This is more expressive than the boolean `localSeoRequired` at the top level.

### Anti-Patterns to Avoid

- **Importing playbooks in action-plan/index.ts without checking circular deps:** `action-plan` already uses `callClaude` from `ai/`; adding `loadPlaybook` from `vertical/detect` is safe as `vertical/` does not import from `action-plan/`.
- **Putting benchmark strings inside `<untrusted_content>`:** Benchmark data is hardcoded in TypeScript constants, not scraped — it belongs outside the untrusted fence (same as industry name and confidence score).
- **Forgetting to remove `'restaurant'` and `'legal'` from `local-service.ts` subtypes:** This causes dual classification — a page could be detected as `restaurant` by schema.org but the playbook would still list it as a subtype of `local_service`. Clean removal required.
- **Adding `education` or `finance` playbook files:** Out of scope per D-03/D-04. Stubs remain as union type entries only.
- **Using max_tokens > 10 for Haiku classification:** The existing pattern uses `max_tokens: 10` — the response is one word. Do not increase this.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Schema.org type normalization | Custom URL parser | Existing `normalizeSchemaType()` in detect.ts | Already handles `https://schema.org/X` prefix stripping |
| City/district extraction | New NLP library | Existing `extractCityFromText()` + `KNOWN_CITIES` dict | Pattern already works for all 4 new industries (all are local in Poland except SaaS) |
| Confidence score calculation | Custom formula | Existing tier confidence constants (0.95 / 0.90 / 0.80 / 0.60–0.85) | Consistent with established scale; ±0.05 permitted per Claude's Discretion |
| TypeScript type safety for entity variants | Zod or runtime checks | TypeScript union `VerticalEntities` + type casting pattern from entities.ts | Already established — `as HealthcareEntities`, `as Record<string, unknown>` |

**Key insight:** This phase is entirely additive data configuration plus small function additions. The structural patterns are already established and tested. Resist the urge to refactor the existing detection pipeline while adding new entries.

---

## Runtime State Inventory

This phase has no rename/refactor/migration component. All changes are additive code. Existing `local_service` classifications stored in the database JSONB `result` column will retain their old `industry: 'local_service'` value — no data migration is needed or appropriate, as historical analyses are not retroactively re-classified.

**Stored data:** Historical analyses in Supabase `analyses.result` JSONB may contain `industry: 'local_service'` for pages that would now classify as `restaurant` or `legal_service`. This is expected and acceptable — re-analysis of a URL will produce the updated classification. No migration required. [VERIFIED: design intent from CONTEXT.md — "No new DB columns"]

**Nothing found in other categories:** Verified by design scope — no OS-registered state, no secrets, no build artifacts, no live service config affected.

---

## Common Pitfalls

### Pitfall 1: Dual Classification — restaurant/legal still in local_service subtypes

**What goes wrong:** The `Restaurant` schema.org type is remapped from `'local_service'` to `'restaurant'` in `SCHEMA_INDUSTRY_MAP`, but `local-service.ts` still lists `'restaurant'` and `'legal'` in its `subtypes` array. This creates conceptual inconsistency and could confuse downstream consumers that inspect subtypes.

**Why it happens:** The two places (`detect.ts` map and `local-service.ts` subtypes) are not automatically linked — changing one does not change the other.

**How to avoid:** As part of the same task that updates `SCHEMA_INDUSTRY_MAP`, remove `'restaurant'` and `'legal'` from `LocalServicePlaybook.subtypes`. Update comment if present.

**Warning signs:** Test that asserts `LocalServicePlaybook.subtypes` does not contain `'restaurant'` or `'legal'`.

### Pitfall 2: Circular Import — action-plan importing vertical/detect

**What goes wrong:** `action-plan/index.ts` needs to call `loadPlaybook()` from `vertical/detect.ts`. If `vertical/detect.ts` ever imported from `action-plan/`, this would be circular. Currently it does not.

**Why it happens:** The `detect.ts` file has an existing comment: `// NOTE: Do NOT import callClaude from '../ai/index' — creates a circular dependency.` The same guard applies to importing from `action-plan/`.

**How to avoid:** Verify the import direction before adding: `action-plan` → `vertical/detect` is safe. Never introduce the reverse.

**Warning signs:** TypeScript compiler or Vitest throwing "circular dependency detected" at import time.

### Pitfall 3: Haiku max_tokens exhausted by longer industry names

**What goes wrong:** `legal_service` is 13 characters. The current `max_tokens: 10` setting was sufficient for the longest existing valid response (`local_service` = 13 chars). With the new industries, the longest token response is still `legal_service` (13 chars). However, `max_tokens: 10` is a token count, not character count. 13 characters is typically 3–4 tokens in the Anthropic tokenizer — well within 10.

**Why it happens:** Confusion between character count and token count.

**How to avoid:** The existing `max_tokens: 10` is adequate. No change needed. [ASSUMED — token math based on training knowledge; Anthropic tokenizer typically encodes `legal_service` as ~3 tokens]

**Warning signs:** Haiku response gets truncated (response ends mid-word). Unlikely, but if observed, increase to `max_tokens: 20`.

### Pitfall 4: Missing `loadPlaybook` import in action-plan/index.ts

**What goes wrong:** `buildActionPlanPrompt()` needs `loadPlaybook` to fetch benchmarks, but the import is not currently in `action-plan/index.ts`.

**Why it happens:** The import must be added explicitly — it is not currently there.

**How to avoid:** Add `import { loadPlaybook } from '../vertical/detect';` to `action-plan/index.ts`.

**Warning signs:** TypeScript error `Cannot find name 'loadPlaybook'` during build.

### Pitfall 5: `SaasEntities` referencing city/district when localSeoRequired is false

**What goes wrong:** SaaS pages are not local businesses. Extracting city/district for SaaS entities would produce meaningless data (a SaaS product page mentioning "Warszawa" in a case study is not a Warsaw business).

**Why it happens:** The generic `extractCityFromText()` helper is shared across industries and may find false positives.

**How to avoid:** `extractSaasEntities()` should NOT call `extractCityFromText()` or `extractDistrictFromText()`. `SaasEntities` should not include city/district fields. The `SaasPlaybook.localSeoRequired` = false signals this at the playbook level too.

**Warning signs:** SaaS entity extraction returning city values from content references, contaminating the `location?` field in `IndustryResult`.

---

## Recommended Keyword Heuristics Per Industry

These are Claude's Discretion items with recommended values. [ASSUMED — based on domain knowledge of Polish SEO market; planner should treat as strong defaults, not locked values]

### Healthcare Keywords (Polish + English)

```typescript
const HEALTHCARE_KEYWORDS = [
  // Polish
  'klinika', 'przychodnia', 'gabinet', 'lekarz', 'dentysta', 'stomatolog',
  'specjalista', 'wizyta', 'konsultacja', 'NFZ', 'prywatny', 'ortopeda',
  'kardiolog', 'ginekolog', 'pediatra', 'chirurg', 'neurolog', 'dermatolog',
  // English (for mixed-language pages)
  'clinic', 'doctor', 'physician', 'medical', 'healthcare', 'appointment',
];
```

### Legal Service Keywords (Polish + English)

```typescript
const LEGAL_KEYWORDS = [
  // Polish
  'kancelaria', 'prawnik', 'adwokat', 'radca', 'notariusz', 'prawny',
  'porady prawne', 'obsługa prawna', 'prawo', 'sprawa sądowa', 'umowa',
  'odszkodowanie', 'alimenty', 'rozwód', 'nieruchomości prawnik',
  // English
  'law firm', 'attorney', 'lawyer', 'legal', 'counsel', 'litigation',
];
```

### Restaurant Keywords (Polish + English)

```typescript
const RESTAURANT_KEYWORDS = [
  // Polish
  'restauracja', 'menu', 'dania', 'kuchnia', 'rezerwacja', 'stolik',
  'zamów jedzenie', 'dostawa jedzenia', 'pizza', 'sushi', 'bistro', 'kawiarnia',
  'czynne', 'godziny otwarcia restauracji', 'opinie restauracji',
  // English
  'restaurant', 'cuisine', 'reservation', 'menu', 'dining', 'food delivery',
];
```

### SaaS Keywords (Polish + English)

```typescript
const SAAS_KEYWORDS = [
  // Polish
  'oprogramowanie', 'aplikacja', 'platforma', 'abonament', 'plan cenowy',
  'integracje', 'API', 'bezpłatna wersja próbna', 'demo', 'funkcje',
  // English (dominant for SaaS)
  'software', 'pricing', 'features', 'integrations', 'free trial', 'demo',
  'saas', 'platform', 'subscription', 'enterprise', 'api', 'dashboard',
  'onboarding', 'workflow', 'automation',
];
```

---

## Recommended Benchmark Values Per Industry

[ASSUMED — based on domain knowledge of SEO benchmarks; numeric values are reasonable defaults for the planner to use, not verified against a specific study]

| Industry | avgWordCount | avgFaqCount | avgH2Count | localSeoRequired |
|----------|-------------|-------------|------------|-----------------|
| healthcare | 1200–1600 → use 1400 | 5–7 → use 6 | 4–6 → use 5 | `'district + city'` |
| legal_service | 1000–1500 → use 1200 | 4–6 → use 5 | 4–5 → use 4 | `'district + city'` |
| restaurant | 600–1000 → use 800 | 3–5 → use 4 | 3–4 → use 3 | `'city only'` |
| saas | 1500–2500 → use 2000 | 6–10 → use 8 | 6–8 → use 7 | `false` |

---

## Recommended Entity Interface Designs

[ASSUMED — based on domain knowledge; Claude's Discretion per CONTEXT.md]

```typescript
// Add to src/modules/vertical/types.ts

export interface HealthcareEntities {
  city?: string;
  district?: string;
  specialization?: string;    // e.g., 'ortopeda', 'dentysta', 'kardiolog'
  doctorName?: string;
  clinicName?: string;
  certifications?: string[];
}

export interface LegalServiceEntities {
  city?: string;
  district?: string;
  practiceArea?: string;      // e.g., 'prawo rodzinne', 'prawo nieruchomości'
  firmName?: string;
  attorneyName?: string;
}

export interface RestaurantEntities {
  city?: string;
  district?: string;
  cuisineType?: string;       // e.g., 'włoska', 'japońska', 'polska'
  restaurantName?: string;
  priceRange?: string;
  openingHours?: string;
}

export interface SaasEntities {
  productName?: string;
  pricingModel?: string;      // e.g., 'monthly', 'annual', 'freemium'
  integrationCount?: number;
  targetAudience?: string;    // e.g., 'SMB', 'enterprise', 'developers'
}

// Update VerticalEntities union:
export type VerticalEntities =
  | RealEstateEntities
  | HospitalityEntities
  | LocalServiceEntities
  | EcommerceEntities
  | HealthcareEntities
  | LegalServiceEntities
  | RestaurantEntities
  | SaasEntities
  | Record<string, never>;
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `Restaurant: 'local_service'` in SCHEMA_INDUSTRY_MAP | `Restaurant: 'restaurant'` | Phase 13 | Cleaner industry signal, dedicated playbook |
| `LegalService: 'local_service'` in SCHEMA_INDUSTRY_MAP | `LegalService: 'legal_service'` | Phase 13 | Practice area keywords, trust signals separate from plumbers/salons |
| `healthcare` stub (no playbook) | `healthcare` with full playbook | Phase 13 | Detection now produces meaningful enrichment |
| `saas` stub (no playbook) | `saas` with full playbook | Phase 13 | Feature/pricing/comparison intent keywords now active |
| `IndustryPlaybook` has no benchmark data | `IndustryPlaybook.benchmarks?` optional field | Phase 13 | Action plan can reference top-ranking page metrics |

**Deprecated/outdated after Phase 13:**
- `'restaurant'` as a valid subtype in `LocalServicePlaybook.subtypes` — remove entirely
- `'legal'` as a valid subtype in `LocalServicePlaybook.subtypes` — remove entirely
- `education` and `finance` comments that say `// stub — no playbook in Phase 6` — update to `// stub — no playbook in Phase 13`

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `max_tokens: 10` in Haiku call is sufficient for `legal_service` (longest new response) | Pitfall 3 | Haiku response truncated; fix by increasing to 20 |
| A2 | Benchmark numeric values (avgWordCount, avgFaqCount, avgH2Count) per industry | Recommended Benchmark Values table | AI Action Plan references inaccurate benchmarks; low impact — planner can adjust numbers |
| A3 | Keyword heuristic word lists per industry | Recommended Keyword Heuristics section | Detection misses pages or produces false positives; fixable by tuning word lists |
| A4 | `SaasEntities.integrationCount` extraction is feasible via regex | Entity interface design section | No reliable pattern to extract a number without structured data; field may always be undefined |
| A5 | `action-plan/index.ts` importing `loadPlaybook` from `vertical/detect` does not create a circular dependency | Pattern 4 / Pitfall 2 | TypeScript compilation error at import time; verified by reading both files — no circular path exists |

---

## Open Questions

1. **What happens to the `MedicalBusiness` schema.org type?**
   - What we know: `MedicalBusiness: 'local_service'` currently exists in SCHEMA_INDUSTRY_MAP
   - What's unclear: Should `MedicalBusiness` also map to `'healthcare'`? It is a broader schema.org parent type that includes `Dentist`, `Hospital`, etc.
   - Recommendation: Map `MedicalBusiness: 'healthcare'` — it is a superset of all medical entity types. Remove from `local_service` mapping.

2. **Should the `classifyByHeuristics` function be refactored to use a data-driven approach?**
   - What we know: Currently the 4 existing keyword sets are hardcoded inline (lines 141–145 of detect.ts). Adding 4 more sets will make this section long.
   - What's unclear: Whether the planner should refactor to a data-driven array or just append 4 more entries.
   - Recommendation: Append 4 more entries to `KEYWORD_SETS` array — same pattern, no refactoring needed. Total 8 entries is still readable.

3. **Should `URL_SLUG_PATTERNS` use a single combined regex per industry or separate entries?**
   - What we know: Current pattern is one `{ pattern: RegExp; industry: Industry }` entry per regex, but each can match multiple slugs using `|` alternation.
   - What's unclear: Whether one entry per industry (with `|` alternation) or one entry per slug is clearer.
   - Recommendation: One entry per industry with alternation (e.g., `/\/klinika|\/gabinet-lekarski|\/przychodnia/`) — consistent with the existing hospitality pattern `/\/hotel|\/nocleg|\/pensjonat/`.

---

## Environment Availability

Step 2.6: SKIPPED — this phase is a pure code/TypeScript module extension. No external CLI tools, services, runtimes, or databases are introduced. The only external call is the existing Claude Haiku API call in `detect.ts`, which is already operational.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest ^4.1.4 |
| Config file | `vitest.config.mts` (project root) |
| Quick run command | `npx vitest run tests/unit/vertical-detect.test.ts tests/unit/vertical-entities.test.ts` |
| Full suite command | `npm run test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| VERT-11 | `MedicalClinic` schema → `healthcare` industry | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-11 | `/klinika/` URL slug → `healthcare` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-11 | Healthcare keyword heuristics → `healthcare` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-11 | `extractEntities(page, 'healthcare')` returns `HealthcareEntities` shape | unit | `npx vitest run tests/unit/vertical-entities.test.ts` | ✅ extend existing |
| VERT-12 | `LegalService` schema → `legal_service` (not `local_service`) | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-12 | `/kancelaria/` URL slug → `legal_service` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-12 | Legal keyword heuristics → `legal_service` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-12 | `extractEntities(page, 'legal_service')` returns `LegalServiceEntities` shape | unit | `npx vitest run tests/unit/vertical-entities.test.ts` | ✅ extend existing |
| VERT-12 | `LocalServicePlaybook.subtypes` does NOT contain `'restaurant'` or `'legal'` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ❌ Wave 0 — new test needed |
| VERT-13 | `Restaurant` schema → `restaurant` (not `local_service`) | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-13 | `/restauracja/` URL slug → `restaurant` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-13 | Restaurant keyword heuristics → `restaurant` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-13 | `extractEntities(page, 'restaurant')` returns `RestaurantEntities` shape | unit | `npx vitest run tests/unit/vertical-entities.test.ts` | ✅ extend existing |
| VERT-14 | `SoftwareApplication` schema → `saas` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-14 | `/pricing` URL slug → `saas` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-14 | SaaS keyword heuristics → `saas` | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ✅ extend existing |
| VERT-14 | `extractEntities(page, 'saas')` does NOT populate city/district | unit | `npx vitest run tests/unit/vertical-entities.test.ts` | ❌ Wave 0 — new test needed |
| ALL | `loadPlaybook('healthcare' | 'legal_service' | 'restaurant' | 'saas')` returns non-null playbook | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ❌ Wave 0 — new test needed |
| ALL | `buildActionPlanPrompt()` includes benchmark lines when playbook has benchmarks | unit | `npx vitest run tests/unit/action-plan.test.ts` | ❌ Wave 0 — new test needed |

### Test Fixture Patterns for New Industries

Each new industry needs a `makePage()` call with the relevant signals. The existing `makePage` helper in both test files produces a full `SanitizedPage` object. Tests should follow this exact shape:

```typescript
// Tier 1: Schema detection test pattern
it('detects healthcare from MedicalClinic schema type', async () => {
  const result = await detectIndustry(makePage({ structuredDataTypes: ['MedicalClinic'] }));
  expect(result.industry).toBe('healthcare');
  expect(result.confidence).toBeGreaterThanOrEqual(0.9);
});

// Tier 2: URL slug detection test pattern
it('detects legal_service from /kancelaria/ URL slug', async () => {
  const result = await detectIndustry(
    makePage({ url: 'https://example.com/kancelaria/prawo-rodzinne-warszawa' }),
  );
  expect(result.industry).toBe('legal_service');
  expect(result.confidence).toBeGreaterThanOrEqual(0.85);
});

// Tier 4: Keyword heuristics test pattern
it('detects restaurant from keyword signals in title + h1', async () => {
  const result = await detectIndustry(
    makePage({
      title: 'Restauracja Włoska Kraków — Menu i Rezerwacje',
      h1: 'Najlepsza kuchnia włoska w Krakowie',
      h2s: ['Nasze dania', 'Rezerwacja stolika'],
    }),
  );
  expect(result.industry).toBe('restaurant');
});

// Promotion regression test pattern
it('detects restaurant NOT local_service for Restaurant schema type', async () => {
  const result = await detectIndustry(makePage({ structuredDataTypes: ['Restaurant'] }));
  expect(result.industry).toBe('restaurant');
  expect(result.industry).not.toBe('local_service');
});

// Entity extraction test pattern
it('extracts healthcare entities from clinic page', () => {
  const page = makePage({
    title: 'Klinika Ortopedyczna Warszawa Mokotów — Dr Kowalski',
    h1: 'Ortopeda prywatny Warszawa',
  });
  const entities = extractEntities(page, 'healthcare') as HealthcareEntities;
  expect(entities.specialization).toBeTruthy();
  expect(entities.city).toBe('Warszawa');
  expect(entities.district).toBe('Mokotów');
});

// SaaS non-local test pattern
it('does not extract city for saas entities', () => {
  const page = makePage({
    title: 'ProjectManager SaaS — Free Trial | Features | Pricing',
    h1: 'The best project management platform',
    bodyText: 'Trusted by teams in Warszawa and beyond.',
  });
  const entities = extractEntities(page, 'saas') as SaasEntities;
  expect((entities as Record<string, unknown>).city).toBeUndefined();
  expect((entities as Record<string, unknown>).district).toBeUndefined();
});

// loadPlaybook smoke test
it('loadPlaybook returns non-null for all new industries', () => {
  expect(loadPlaybook('healthcare')).not.toBeNull();
  expect(loadPlaybook('legal_service')).not.toBeNull();
  expect(loadPlaybook('restaurant')).not.toBeNull();
  expect(loadPlaybook('saas')).not.toBeNull();
});

// LocalServicePlaybook subtype removal regression
it('LocalServicePlaybook does not list restaurant or legal as subtypes', () => {
  const playbook = loadPlaybook('local_service');
  expect(playbook?.subtypes).not.toContain('restaurant');
  expect(playbook?.subtypes).not.toContain('legal');
});
```

### Sampling Rate

- **Per task commit:** `npx vitest run tests/unit/vertical-detect.test.ts tests/unit/vertical-entities.test.ts`
- **Per wave merge:** `npm run test:unit`
- **Phase gate:** `npm run test` (all unit tests) green before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `tests/unit/vertical-detect.test.ts` — add describe blocks for healthcare, legal_service, restaurant, saas (Tier 1, 2, 4 per industry) + regression tests for `restaurant`/`legal_service` NOT mapping to `local_service` + `loadPlaybook` smoke tests + `LocalServicePlaybook.subtypes` regression
- [ ] `tests/unit/vertical-entities.test.ts` — add describe blocks for healthcare, legal_service, restaurant entities + SaaS no-city regression test
- [ ] `tests/unit/action-plan.test.ts` — add test for `buildActionPlanPrompt()` including benchmark lines when `industryResult.industry` maps to a playbook with `benchmarks`

*(No new test files needed — all additions go into the two existing vertical test files and the action-plan test file.)*

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | no | Playbook data is hardcoded TypeScript constants, not user input |
| V6 Cryptography | no | — |

### Key Security Constraint (Non-Negotiable from CLAUDE.md)

Benchmark data injected by `buildActionPlanPrompt()` is **system-computed** (hardcoded TypeScript constants in playbook files). It MUST be placed in the prompt **outside** the `<untrusted_content>` fence, alongside the existing industry name and confidence score. This is explicitly safe — the security fence only protects scraped web content.

No new threat patterns introduced by this phase. All new code paths are pure data lookups and string concatenation with system-controlled values.

---

## Project Constraints (from CLAUDE.md)

| Constraint | Impact on This Phase |
|------------|---------------------|
| TypeScript strict mode — no `any`, no unsafe type assertions | Entity extraction functions must use typed return types; when casting use `as HealthcareEntities` pattern (consistent with existing code) |
| No business logic in `app/` directory | All new code in `src/modules/vertical/` and `src/modules/action-plan/` — no route handler changes |
| All AI output boundaries validated with Zod | Not applicable — no new Claude calls introduced; Haiku call unchanged |
| No raw external data in LLM system prompts | Benchmark data is hardcoded constants — safe outside untrusted fence |
| No Playwright/Puppeteer | Not applicable |
| After every task: run tests appropriate to scope | Vertical unit tests after each playbook + detect.ts + entities.ts task |
| Comments only when WHY is non-obvious | Playbook fields are self-documenting; only add comments for `localSeoRequired: false` on SaaS to explain the exception |

---

## Sources

### Primary (HIGH confidence)
- `src/modules/vertical/types.ts` — current Industry union, IndustryPlaybook interface, VerticalEntities [VERIFIED: codebase read]
- `src/modules/vertical/detect.ts` — SCHEMA_INDUSTRY_MAP, URL_SLUG_PATTERNS, PLAYBOOK_MAP, classifyByHaiku, confidence tier constants [VERIFIED: codebase read]
- `src/modules/vertical/entities.ts` — extractEntities switch, KNOWN_CITIES/DISTRICTS, all entity extract functions [VERIFIED: codebase read]
- `src/modules/vertical/index.ts` — current public exports [VERIFIED: codebase read]
- `src/modules/vertical/playbooks/real-estate.ts` — canonical playbook structure [VERIFIED: codebase read]
- `src/modules/vertical/playbooks/local-service.ts` — subtypes to be modified [VERIFIED: codebase read]
- `src/modules/action-plan/index.ts` — buildActionPlanPrompt() Industry Context injection point [VERIFIED: codebase read]
- `src/modules/analysis/types.ts` — FullAnalysisResult includes `industryResult?: IndustryResult` [VERIFIED: codebase read]
- `.planning/phases/13-industry-intelligence-v2/13-CONTEXT.md` — all locked decisions [VERIFIED: codebase read]
- `tests/unit/vertical-detect.test.ts` — 32 existing tests, makePage helper, mock pattern [VERIFIED: codebase read + test run]
- `tests/unit/vertical-entities.test.ts` — entity extraction test patterns [VERIFIED: codebase read]
- `vitest.config.mts` — test runner config, include glob [VERIFIED: codebase read]

### Secondary (MEDIUM confidence)
- schema.org type names (`MedicalClinic`, `Physician`, `Hospital`, `Dentist`, `Attorney`, `Notary`, `FoodEstablishment`, `CafeOrCoffeeShop`, `FastFoodRestaurant`, `SoftwareApplication`, `WebApplication`) — standard schema.org vocabulary [ASSUMED: schema.org types are well-known; not fetched from schema.org in this session]

### Tertiary (LOW confidence)
- Benchmark numeric values (avgWordCount, avgFaqCount, avgH2Count) per industry — no primary source verified in this session [ASSUMED]
- Keyword heuristic word lists — domain knowledge, not verified against corpus [ASSUMED]
- Token count for `legal_service` in Haiku tokenizer — [ASSUMED]

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new dependencies; all patterns verified in existing codebase
- Architecture: HIGH — extension of established patterns; all integration points verified by code read
- Pitfalls: HIGH — identified from direct code analysis (circular dep risk, dual classification, SaaS no-city)
- Benchmark values: LOW — assumed domain knowledge, not verified against SEO studies
- Keyword heuristics: MEDIUM — reasonable Polish/English terms for each vertical; tunable after ship

**Research date:** 2026-06-02
**Valid until:** 2026-07-02 (stable TypeScript module — no fast-moving dependencies)
