# Phase 14: Industry Intelligence v3 - Pattern Map

**Mapped:** 2026-06-02
**Files analyzed:** 9 (2 new + 7 modified)
**Analogs found:** 9 / 9

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/modules/vertical/playbooks/education.ts` | config | transform | `src/modules/vertical/playbooks/healthcare.ts` | exact |
| `src/modules/vertical/playbooks/finance.ts` | config | transform | `src/modules/vertical/playbooks/healthcare.ts` | exact |
| `src/modules/vertical/types.ts` | model | transform | `src/modules/vertical/types.ts` (existing) | exact (modify) |
| `src/modules/vertical/detect.ts` | service | request-response | `src/modules/vertical/detect.ts` (existing) | exact (modify) |
| `src/modules/vertical/entities.ts` | service | transform | `src/modules/vertical/entities.ts` (existing) | exact (modify) |
| `src/modules/vertical/playbooks/local-service.ts` | config | transform | `src/modules/vertical/playbooks/local-service.ts` (existing) | exact (modify) |
| `src/modules/vertical/index.ts` | config | transform | `src/modules/vertical/index.ts` (existing) | exact (modify) |
| `src/modules/action-plan/index.ts` | service | request-response | `src/modules/action-plan/index.ts` (existing) | exact (modify) |
| `tests/unit/vertical-detect.test.ts` | test | transform | `tests/unit/vertical-detect.test.ts` (existing) | exact (modify) |
| `tests/unit/vertical-entities.test.ts` | test | transform | `tests/unit/vertical-entities.test.ts` (existing) | exact (modify) |
| `tests/unit/action-plan.test.ts` | test | transform | `tests/unit/action-plan.test.ts` (existing) | exact (modify) |

---

## Pattern Assignments

### `src/modules/vertical/playbooks/education.ts` (config, transform — NEW)

**Analog:** `src/modules/vertical/playbooks/healthcare.ts`

**Imports pattern** (line 1 of healthcare.ts):
```typescript
import type { IndustryPlaybook } from '../types';
```

**Core playbook structure** (healthcare.ts lines 1–39 as template):
```typescript
import type { IndustryPlaybook } from '../types';

export const HealthcarePlaybook: IndustryPlaybook = {
  industry: 'healthcare',
  subtypes: ['clinic', 'dental', 'specialist', 'hospital', 'pharmacy'],
  signals: {
    required: ['city', 'specialization'],
    optional: ['district', 'doctorName', 'clinicName', 'certifications'],
  },
  keywordPatterns: [ /* ... */ ],
  localSeoRequired: true,
  contentSections: [ /* ... */ ],
  faqTemplates: [ /* ... */ ],
  benchmarks: {
    avgWordCount: 1400,
    avgFaqCount: 6,
    avgH2Count: 5,
    localSeoRequired: 'district + city',
  },
};
```

**EducationPlaybook target shape** (D-01, D-02, D-03):

Two subtypes (`local_education`, `online_education`) with differing `localSeoRequired` and benchmark values:

```typescript
import type { IndustryPlaybook } from '../types';

export const EducationPlaybook: IndustryPlaybook = {
  industry: 'education',
  subtypes: ['local_education', 'online_education'],
  signals: {
    // local_education: city + district + subjectArea + level
    // online_education: courseType + level + accreditation
    required: ['level'],
    optional: ['city', 'district', 'subjectArea', 'courseType', 'accreditation'],
  },
  keywordPatterns: [
    '{subjectArea} szkoła {city}',
    '{subjectArea} kurs {city}',
    'szkoła językowa {city}',
    'kurs {subjectArea} online',
    'kurs {subjectArea} {city} opinie',
    '{level} {subjectArea} certyfikat',
  ],
  localSeoRequired: true, // true for local_education; online_education overrides at subtype level
  contentSections: [
    'Program nauczania',
    'Kwalifikacje nauczycieli',
    'Certyfikaty i akredytacje',
    'Lokalizacja i godziny zajęć',
    'Opinie słuchaczy',
  ],
  faqTemplates: [
    'Jakie certyfikaty oferuje {schoolName} w {city}?',
    'Czy kurs {subjectArea} jest akredytowany przez MEN?',
    'Jak długo trwa kurs {subjectArea}?',
    'Czy można uczyć się {subjectArea} online?',
    'Ile kosztuje {subjectArea} w {city}?',
    'Jakie są kwalifikacje nauczycieli {subjectArea}?',
  ],
  benchmarks: {
    // local_education benchmark (word-count heavy with local FAQ)
    avgWordCount: 1600,
    avgFaqCount: 6,
    avgH2Count: 5,
    localSeoRequired: 'district + city',
  },
};
```

**Key differences from healthcare.ts analog:**
- `industry: 'education'`
- `subtypes`: `['local_education', 'online_education']` (D-01)
- `signals.required`: `['level']` — shared by both subtypes
- `signals.optional`: includes both local (`city`, `district`, `subjectArea`) and online (`courseType`, `accreditation`) fields
- Trust signals in `faqTemplates` focus on MEN certifications, pedagogical credentials (D-02)
- `benchmarks.avgWordCount: 1600` (local_education is word-count heavy — D-03)
- `benchmarks.avgFaqCount: 6` (online_education has higher FAQ count around course outcomes; use online benchmark for shared field, or use the local value — D-03 specifies `online_education` has "higher avgFaqCount around course outcomes"; planner should use 8 for online_education if it creates separate constants)

---

### `src/modules/vertical/playbooks/finance.ts` (config, transform — NEW)

**Analog:** `src/modules/vertical/playbooks/healthcare.ts`

Finance is local and YMYL — closest structural match is healthcare (also local, also trust-signal heavy).

**Core playbook structure** (healthcare.ts lines 1–39 as template, see above).

**FinancePlaybook target shape** (D-04, D-05):

```typescript
import type { IndustryPlaybook } from '../types';

export const FinancePlaybook: IndustryPlaybook = {
  industry: 'finance',
  subtypes: ['credit_advisor', 'accounting', 'tax_advisor', 'insurance'],
  signals: {
    required: ['city', 'serviceType'],
    optional: ['district', 'licenseNumber'],
  },
  keywordPatterns: [
    '{serviceType} {city}',
    '{serviceType} {district} {city}',
    'doradca kredytowy {city}',
    'biuro rachunkowe {city}',
    '{serviceType} opinie {city}',
    '{serviceType} tanie {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Zakres usług finansowych',
    'Licencje i certyfikaty zawodowe',
    'O nas — kwalifikacje i doświadczenie',
    'Lokalizacja i kontakt',
    'Opinie klientów',
    'Zastrzeżenia prawne',   // YMYL regulatory disclaimer (D-05)
  ],
  faqTemplates: [
    'Czym zajmuje się {serviceType} w {city}?',
    'Czy {serviceType} ma licencję KNF?',
    'Ile kosztuje {serviceType} w {city}?',
    'Jak sprawdzić certyfikaty doradcy finansowego?',
    'Jakie dokumenty potrzebuję do {serviceType}?',
  ],
  benchmarks: {
    avgWordCount: 1400,
    avgFaqCount: 5,
    avgH2Count: 5,
    localSeoRequired: 'district + city',
  },
};
```

**Key differences from healthcare.ts analog:**
- `industry: 'finance'`
- `subtypes`: `['credit_advisor', 'accounting', 'tax_advisor', 'insurance']` (D-04)
- `signals.required`: `['city', 'serviceType']` — same pattern as local_service
- `signals.optional`: `['district', 'licenseNumber']` — licenseNumber surfaces KNF license (D-05)
- `contentSections` includes 'Zastrzeżenia prawne' (YMYL regulatory disclaimer — D-05)
- `faqTemplates` include KNF license question (D-05 E-E-A-T signal)
- `localSeoRequired: true` (D-04)
- `benchmarks.avgWordCount: 1400` (local financial service pages, comparable to healthcare)

---

### `src/modules/vertical/types.ts` (model, transform — MODIFY)

**Analog:** `src/modules/vertical/types.ts` itself (additive extension)

**Current Industry union** (lines 1–12) — education and finance are already present as stubs:
```typescript
export type Industry =
  | 'real_estate'
  | 'hospitality'
  | 'local_service'
  | 'ecommerce'
  | 'healthcare'
  | 'legal_service'
  | 'restaurant'
  | 'saas'
  | 'education' // stub — no playbook in Phase 13
  | 'finance' // stub — no playbook in Phase 13
  | 'unknown';
```

**Required change — update stub comments only:**
```typescript
  | 'education'   // remove "stub" comment — full playbook added in Phase 14
  | 'finance'     // remove "stub" comment — full playbook added in Phase 14
```

**Current VerticalEntities union** (lines 82–91):
```typescript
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

**Add 2 new interfaces** after `SaasEntities` (lines 75–80) following the exact same pattern as `HealthcareEntities` (lines 49–56):
```typescript
export interface EducationEntities {
  city?: string;
  district?: string;
  subjectArea?: string;
  level?: string;
  accreditation?: string;
}

export interface FinanceEntities {
  city?: string;
  district?: string;
  serviceType?: string;
  licenseNumber?: string;
}
```

**Updated VerticalEntities union** — append 2 new interfaces before the catch-all:
```typescript
export type VerticalEntities =
  | RealEstateEntities
  | HospitalityEntities
  | LocalServiceEntities
  | EcommerceEntities
  | HealthcareEntities
  | LegalServiceEntities
  | RestaurantEntities
  | SaasEntities
  | EducationEntities
  | FinanceEntities
  | Record<string, never>;
```

**No changes required to `IndustryPlaybook` interface** — the `benchmarks?` field was already added in Phase 13 (lines 117–123).

---

### `src/modules/vertical/detect.ts` (service, request-response — MODIFY)

**Analog:** `src/modules/vertical/detect.ts` itself (additive extension)

**Current imports block** (lines 1–13) — already imports 8 playbooks:
```typescript
import { RealEstatePlaybook } from './playbooks/real-estate';
import { HospitalityPlaybook } from './playbooks/hospitality';
import { LocalServicePlaybook } from './playbooks/local-service';
import { EcommercePlaybook } from './playbooks/ecommerce';
import { HealthcarePlaybook } from './playbooks/healthcare';
import { LegalServicePlaybook } from './playbooks/legal-service';
import { RestaurantPlaybook } from './playbooks/restaurant';
import { SaasPlaybook } from './playbooks/saas';
```

**Add 2 new import lines** after line 13:
```typescript
import { EducationPlaybook } from './playbooks/education';
import { FinancePlaybook } from './playbooks/finance';
```

**Current SCHEMA_INDUSTRY_MAP** (lines 37–76) — no education or finance entries exist yet.

**Add new entries** following the existing group comment pattern:
```typescript
  // Education (D-09)
  EducationalOrganization: 'education',
  Course: 'education',
  CollegeOrUniversity: 'education',
  // Finance (D-10)
  FinancialService: 'finance',
  Bank: 'finance',
  InsuranceAgency: 'finance',
```

Confidence for schema-based detection is 0.95 (inherited from `classifyBySchema` function — no change needed there).

**Current URL_SLUG_PATTERNS** (lines 78–86) — currently has 7 entries:
```typescript
const URL_SLUG_PATTERNS: Array<{ pattern: RegExp; industry: Industry }> = [
  { pattern: /\/apartament|\/mieszkanie|\/dom-na-sprzedaz|\/nieruchomosc/, industry: 'real_estate' },
  { pattern: /\/hotel|\/nocleg|\/pensjonat/, industry: 'hospitality' },
  { pattern: /\/sklep|\/produkt|\/kategoria/, industry: 'ecommerce' },
  { pattern: /\/klinika|\/gabinet-lekarski|\/przychodnia/, industry: 'healthcare' },
  { pattern: /\/kancelaria|\/prawnik|\/adwokat/, industry: 'legal_service' },
  { pattern: /\/restauracja|\/menu|\/rezerwacja-stolika/, industry: 'restaurant' },
  { pattern: /\/pricing|\/features|\/integrations/, industry: 'saas' },
];
```

**Add 2 new entries** (Claude's Discretion from CONTEXT.md):
```typescript
  { pattern: /\/szkola|\/kurs|\/szkolenie|\/edukacja|\/nauczyciel/, industry: 'education' },
  { pattern: /\/doradca-kredytowy|\/biuro-rachunkowe|\/ksiegowosc|\/ubezpieczenia|\/podatki/, industry: 'finance' },
```

**Current keyword constants** (lines 88–116) — 8 arrays declared. **Add 2 new keyword arrays** after SAAS_KEYWORDS following the same `const KEYWORD_ARRAY = [...]` pattern:
```typescript
const EDUCATION_KEYWORDS = [
  'szkoła', 'kurs', 'szkolenie', 'edukacja', 'nauczyciel', 'pedagog',
  'egzamin', 'certyfikat', 'akredytacja', 'kwalifikacje', 'uczelnia',
  'liceum', 'przedszkole', 'korepetycje', 'lekcje', 'język obcy',
  'school', 'course', 'training', 'education', 'learning', 'certification',
  'e-learning', 'bootcamp', 'syllabus', 'curriculum', 'accreditation',
];
const FINANCE_KEYWORDS = [
  'doradca kredytowy', 'biuro rachunkowe', 'doradca podatkowy',
  'ubezpieczenia', 'kredyt', 'pożyczka', 'hipoteka', 'księgowość',
  'podatek', 'rozliczenie', 'KNF', 'licencja finansowa', 'agent ubezpieczeniowy',
  'financial advisor', 'accounting', 'insurance', 'tax', 'loan', 'mortgage',
];
```

**Current KEYWORD_SETS array** (lines 193–202 inside `classifyByHeuristics`):
```typescript
const KEYWORD_SETS: Array<{ keywords: string[]; industry: Industry }> = [
  { keywords: RE_KEYWORDS, industry: 'real_estate' },
  { keywords: HOSPITALITY_KEYWORDS, industry: 'hospitality' },
  { keywords: ECOMMERCE_KEYWORDS, industry: 'ecommerce' },
  { keywords: LOCAL_KEYWORDS, industry: 'local_service' },
  { keywords: HEALTHCARE_KEYWORDS, industry: 'healthcare' },
  { keywords: LEGAL_KEYWORDS, industry: 'legal_service' },
  { keywords: RESTAURANT_KEYWORDS, industry: 'restaurant' },
  { keywords: SAAS_KEYWORDS, industry: 'saas' },
];
```

**Append 2 new entries** (same object shape):
```typescript
  { keywords: EDUCATION_KEYWORDS, industry: 'education' },
  { keywords: FINANCE_KEYWORDS, industry: 'finance' },
```

**Current PLAYBOOK_MAP** (lines 120–129):
```typescript
const PLAYBOOK_MAP: Partial<Record<Industry, IndustryPlaybook>> = {
  real_estate: RealEstatePlaybook,
  hospitality: HospitalityPlaybook,
  local_service: LocalServicePlaybook,
  ecommerce: EcommercePlaybook,
  healthcare: HealthcarePlaybook,
  legal_service: LegalServicePlaybook,
  restaurant: RestaurantPlaybook,
  saas: SaasPlaybook,
};
```

**Add 2 new entries**:
```typescript
  education: EducationPlaybook,
  finance: FinancePlaybook,
```

**Current Haiku system prompt and validIndustries** (lines 226–251):
```typescript
const SYSTEM = `... Reply with exactly one word from: real_estate, hospitality, local_service, ecommerce, healthcare, legal_service, restaurant, saas, unknown.`;
// ...
const validIndustries: Industry[] = [
  'real_estate', 'hospitality', 'local_service', 'ecommerce',
  'healthcare', 'legal_service', 'restaurant', 'saas',
  'unknown',
];
```

**Updated system prompt and validIndustries** — add `education` and `finance`:
```typescript
const SYSTEM = `... Reply with exactly one word from: real_estate, hospitality, local_service, ecommerce, healthcare, legal_service, restaurant, saas, education, finance, or unknown.`;
// ...
const validIndustries: Industry[] = [
  'real_estate', 'hospitality', 'local_service', 'ecommerce',
  'healthcare', 'legal_service', 'restaurant', 'saas',
  'education', 'finance',
  'unknown',
];
```

**New: Local service subtype detection** (D-09, D-11) — add keyword arrays at module scope and a subtype detection function called from `classifyBySchema` or `buildResult`. Pattern follows the existing `HEALTHCARE_KEYWORDS` scan in `classifyByHeuristics`.

Add 3 new keyword constant arrays at module scope (after the existing keyword arrays):
```typescript
const DENTAL_KEYWORDS = ['dentysta', 'stomatolog', 'ortodonta', 'implant', 'wybielanie'];
const SALON_KEYWORDS = ['fryzjer', 'salon piękności', 'kosmetyczka', 'manikur', 'pedicure'];
const PLUMBING_KEYWORDS = ['hydraulik', 'instalacje', 'awaria wod', 'kanalizacja', 'piecyk'];
```

Add a new private function `detectLocalServiceSubtype` called inside `buildResult` when `signal.industry === 'local_service'`:
```typescript
function detectLocalServiceSubtype(page: SanitizedPage): string | undefined {
  const text = [page.title ?? '', page.h1 ?? '', ...(page.h2s ?? []), (page.bodyText ?? '').slice(0, 500)].join(' ').toLowerCase();
  if (DENTAL_KEYWORDS.some((kw) => text.includes(kw))) return 'dental';
  if (SALON_KEYWORDS.some((kw) => text.includes(kw))) return 'salon';
  if (PLUMBING_KEYWORDS.some((kw) => text.includes(kw))) return 'plumbing';
  return undefined;
}
```

Update `buildResult` to call this function (current lines 333–355):
```typescript
function buildResult(signal: ClassifierSignal, page: SanitizedPage): IndustryResult {
  const entities = extractEntities(page, signal.industry);
  // ... existing city/district extraction ...

  // Subtype detection for local_service (D-11)
  const subtype = signal.industry === 'local_service'
    ? (signal.subtype ?? detectLocalServiceSubtype(page))
    : signal.subtype;

  return {
    industry: signal.industry,
    subtype,             // replaces the existing `subtype: signal.subtype`
    // ... rest unchanged ...
  };
}
```

---

### `src/modules/vertical/entities.ts` (service, transform — MODIFY)

**Analog:** `src/modules/vertical/entities.ts` itself (additive extension)

**Current imports block** (lines 1–13) — already imports 8 entity types:
```typescript
import type {
  Industry,
  VerticalEntities,
  RealEstateEntities,
  HospitalityEntities,
  LocalServiceEntities,
  EcommerceEntities,
  HealthcareEntities,
  LegalServiceEntities,
  RestaurantEntities,
  SaasEntities,
} from './types';
```

**Add 2 new type imports** to the existing `import type { ... }` block:
```typescript
  EducationEntities,
  FinanceEntities,
```

**Extraction function pattern** — the canonical template is `extractHealthcareEntities` (lines 176–190):
```typescript
function extractHealthcareEntities(text: string): HealthcareEntities {
  const city = extractCityFromText(text);
  const district = extractDistrictFromText(text);
  const HEALTHCARE_SPECIALIZATIONS = [
    'ortopeda', 'kardiolog', 'ginekolog', 'pediatra', 'chirurg', 'neurolog',
    'dermatolog', 'dentysta', 'stomatolog', 'okulista', 'urolog', 'psychiatra',
  ];
  const lowerText = text.toLowerCase();
  const specialization = HEALTHCARE_SPECIALIZATIONS.find((s) => lowerText.includes(s));
  return {
    ...(city ? { city } : {}),
    ...(district ? { district } : {}),
    ...(specialization ? { specialization } : {}),
  };
}
```

**Education extraction function** (add after `extractSaasEntities`):
- Both `city` and `district` extracted (education is local-SEO — D-01)
- `subjectArea` detected via domain keyword scan
- `level` detected via education level keywords
- `accreditation` detected via MEN/certification keywords (D-02)

```typescript
function extractEducationEntities(text: string): EducationEntities {
  const city = extractCityFromText(text);
  const district = extractDistrictFromText(text);
  const lowerText = text.toLowerCase();

  const SUBJECT_AREAS = ['matematyka', 'język angielski', 'język polski', 'fizyka',
    'chemia', 'biologia', 'historia', 'programowanie', 'informatyka', 'muzyka'];
  const subjectArea = SUBJECT_AREAS.find((s) => lowerText.includes(s));

  const LEVELS = ['podstawowy', 'średni', 'zaawansowany', 'beginners', 'intermediate', 'advanced',
    'liceum', 'podstawówka', 'matura', 'studia'];
  const level = LEVELS.find((l) => lowerText.includes(l));

  const accreditationMatch = /(?:akredytacja|certyfikat MEN|MEN|certyfikowany kurs)/i.exec(text);
  const accreditation = accreditationMatch?.[0];

  return {
    ...(city ? { city } : {}),
    ...(district ? { district } : {}),
    ...(subjectArea ? { subjectArea } : {}),
    ...(level ? { level } : {}),
    ...(accreditation ? { accreditation } : {}),
  };
}
```

**Finance extraction function** (add after `extractEducationEntities`):
- Both `city` and `district` extracted (finance is local-SEO — D-04)
- `serviceType` from FINANCE_SERVICE_TYPES array (same pattern as extractLocalServiceEntities)
- `licenseNumber` via KNF/license pattern regex

```typescript
function extractFinanceEntities(text: string): FinanceEntities {
  const city = extractCityFromText(text);
  const district = extractDistrictFromText(text);
  const lowerText = text.toLowerCase();

  const FINANCE_SERVICE_TYPES = ['kredyty', 'księgowość', 'podatki', 'ubezpieczenia',
    'doradztwo finansowe', 'hipoteka', 'pożyczki'];
  const serviceType = FINANCE_SERVICE_TYPES.find((s) => lowerText.includes(s));

  // KNF license number pattern: "KNF 12345" or "nr licencji 12345"
  const licenseMatch = /(?:KNF|nr licencji|licencja nr)[:\s]*(\d[\d\/\-]+)/i.exec(text);
  const licenseNumber = licenseMatch?.[1];

  return {
    ...(city ? { city } : {}),
    ...(district ? { district } : {}),
    ...(serviceType ? { serviceType } : {}),
    ...(licenseNumber ? { licenseNumber } : {}),
  };
}
```

**Current `extractEntities` switch** (lines 237–259):
```typescript
export function extractEntities(page: SanitizedPage, industry: Industry): VerticalEntities {
  const text = `${page.title ?? ''} ${page.h1 ?? ''} ${(page.h2s ?? []).join(' ')} ${(page.bodyText ?? '').slice(0, 2000)}`;

  switch (industry) {
    case 'real_estate':
      return extractRealEstateEntities(text, page.url);
    case 'hospitality':
      return extractHospitalityEntities(text);
    case 'local_service':
      return extractLocalServiceEntities(text);
    case 'ecommerce':
      return extractEcommerceEntities(text, page.structuredDataTypes);
    case 'healthcare':
      return extractHealthcareEntities(text);
    case 'legal_service':
      return extractLegalServiceEntities(text);
    case 'restaurant':
      return extractRestaurantEntities(text);
    case 'saas':
      return extractSaasEntities(text);
    default:
      return {};
  }
}
```

**Add 2 new cases before `default`** (same `case 'x': return extract*()` pattern):
```typescript
    case 'education':
      return extractEducationEntities(text);
    case 'finance':
      return extractFinanceEntities(text);
```

---

### `src/modules/vertical/playbooks/local-service.ts` (config, transform — MODIFY)

**Analog:** `src/modules/vertical/playbooks/local-service.ts` itself

**Current full file** (lines 1–39):
```typescript
import type { IndustryPlaybook } from '../types';

export const LocalServicePlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['dental', 'salon', 'medical', 'auto_repair', 'plumbing', 'cleaning'],
  signals: { ... },
  // ...
  benchmarks: {
    avgWordCount: 1000,
    avgFaqCount: 5,
    avgH2Count: 4,
    localSeoRequired: 'district + city',
  },
};
```

**Required additions** (D-06, D-07):

Add 3 subtype playbook constants and a `LOCAL_SERVICE_SUBTYPES` dispatch map AFTER `LocalServicePlaybook`. Each subtype constant follows the exact same `IndustryPlaybook` structure:

```typescript
const DentalPlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['dental'],
  signals: {
    required: ['city', 'serviceType'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    'dentysta {city}',
    'stomatolog {district} {city}',
    'ortodonta {city}',
    'implant zębowy {city}',
    'wybielanie zębów {city}',
    'dentysta bez bólu {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Oferta stomatologiczna',
    'Certyfikaty i kwalifikacje dentysty',
    'Nowoczesny sprzęt i technologie',
    'Lokalizacja i godziny przyjęć',
    'Opinie pacjentów',
  ],
  faqTemplates: [
    'Czy dentysta {city} przyjmuje bez umówienia?',
    'Ile kosztuje leczenie kanałowe w {city}?',
    'Czy stomatolog w {city} stosuje znieczulenie?',
    'Jak umówić wizytę u dentysty w {district}?',
    'Czy dentysta {city} leczy dzieci?',
  ],
  benchmarks: {
    avgWordCount: 1100,
    avgFaqCount: 5,
    avgH2Count: 4,
    localSeoRequired: 'district + city',
  },
};

const SalonPlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['salon'],
  signals: {
    required: ['city', 'serviceType'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    'fryzjer {city}',
    'salon fryzjerski {district} {city}',
    'kosmetyczka {city}',
    'salon piękności {city} opinie',
    'manikur hybrydowy {city}',
    'fryzjer {city} tanio',
  ],
  localSeoRequired: true,
  contentSections: [
    'Usługi fryzjerskie i kosmetyczne',
    'Portfolio — zdjęcia przed i po',
    'Cennik usług',
    'Zespół stylistów',
    'Opinie klientów',
  ],
  faqTemplates: [
    'Ile kosztuje strzyżenie u fryzjera w {city}?',
    'Czy salon oferuje koloryzację {city}?',
    'Jak umówić wizytę w salonie fryzjerskim {city}?',
    'Czy kosmetyczka w {city} wykonuje manikur hybrydowy?',
    'Jakie produkty używa salon {city}?',
  ],
  benchmarks: {
    avgWordCount: 900,
    avgFaqCount: 4,
    avgH2Count: 4,
    localSeoRequired: 'district + city',
  },
};

const PlumbingPlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['plumbing'],
  signals: {
    required: ['city', 'serviceType'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    'hydraulik {city}',
    'hydraulik awaryjny {city}',
    'hydraulik {district} {city}',
    'awaria wod-kan {city}',
    'kanalizacja {city} 24h',
    'hydraulik tanio {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Zakres usług hydraulicznych',
    'Szybki czas reakcji i dostępność 24/7',
    'Cennik usług',
    'Obszar działania',
    'Opinie klientów',
  ],
  faqTemplates: [
    'Czy hydraulik {city} pracuje w weekendy?',
    'Ile kosztuje hydraulik w nagłych przypadkach w {city}?',
    'Jak szybko dotrze hydraulik w {city}?',
    'Czy hydraulik {city} oferuje bezpłatną wycenę?',
    'Jakie awarie naprawia hydraulik w {district}?',
  ],
  benchmarks: {
    avgWordCount: 900,
    avgFaqCount: 4,
    avgH2Count: 3,
    localSeoRequired: 'district + city',
  },
};

export const LOCAL_SERVICE_SUBTYPES: Record<string, IndustryPlaybook> = {
  dental: DentalPlaybook,
  salon: SalonPlaybook,
  plumbing: PlumbingPlaybook,
};
```

**`LOCAL_SERVICE_SUBTYPES` export** allows `loadPlaybook()` in `action-plan/index.ts` to call `LOCAL_SERVICE_SUBTYPES[subtype]` for subtype-specific benchmark injection.

---

### `src/modules/vertical/index.ts` (config, transform — MODIFY)

**Analog:** `src/modules/vertical/index.ts` itself

**Current exports** (lines 1–17) — already exports 8 entity types:
```typescript
export type {
  Industry,
  IndustryResult,
  IndustryPlaybook,
  VerticalEntities,
  KeywordSource,
  RealEstateEntities,
  HospitalityEntities,
  LocalServiceEntities,
  EcommerceEntities,
  HealthcareEntities,
  LegalServiceEntities,
  RestaurantEntities,
  SaasEntities,
} from './types';
```

**Add 2 new type exports** to the existing `export type { ... } from './types'` block:
```typescript
  EducationEntities,
  FinanceEntities,
```

---

### `src/modules/action-plan/index.ts` (service, request-response — MODIFY)

**Analog:** `src/modules/action-plan/index.ts` itself

**Current `loadPlaybook` call and benchmark block** (lines 124–138) — already implemented in Phase 13:
```typescript
  if (result.industryResult && result.industryResult.industry !== 'unknown') {
    lines.push(`## Industry: ${result.industryResult.industry} (confidence: ${result.industryResult.confidence.toFixed(2)})`);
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

**Required change** (D-08) — add subtype lookup so `local_service` pages with a recognized subtype use the subtype-specific playbook:

Add import for `LOCAL_SERVICE_SUBTYPES`:
```typescript
import { loadPlaybook, LOCAL_SERVICE_SUBTYPES } from '../vertical/detect';
```

Wait — `LOCAL_SERVICE_SUBTYPES` lives in `local-service.ts`, not `detect.ts`. The import should be:
```typescript
import { LOCAL_SERVICE_SUBTYPES } from '../vertical/playbooks/local-service';
```

Then update the benchmark lookup section:
```typescript
    const industry = result.industryResult.industry;
    const subtype = result.industryResult.subtype;

    // For local_service with a recognized subtype, use the subtype-specific playbook
    const playbook =
      industry === 'local_service' && subtype && LOCAL_SERVICE_SUBTYPES[subtype]
        ? LOCAL_SERVICE_SUBTYPES[subtype]
        : loadPlaybook(industry);

    if (playbook?.benchmarks) {
      // ... same benchmark lines as existing pattern ...
    }
```

**Circular dependency guard:** The direction `action-plan` → `vertical/playbooks/local-service` is safe (one-way). Never introduce `vertical/playbooks` → `action-plan`.

---

### `tests/unit/vertical-detect.test.ts` (test — MODIFY)

**Analog:** `tests/unit/vertical-detect.test.ts` itself — Phase 13 test blocks (lines 198–359) are the exact template.

**Current Phase 13 test block pattern** (lines 198–229 as template):
```typescript
// ── Phase 13: Healthcare detection ──────────────────────────────────────────
describe('detectIndustry — healthcare', () => {
  it('detects healthcare from MedicalClinic schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['MedicalClinic'] }));
    expect(result.industry).toBe('healthcare');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects healthcare from /klinika/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/klinika/ortopeda-warszawa' }),
    );
    expect(result.industry).toBe('healthcare');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('detects healthcare from keyword signals', async () => {
    const result = await detectIndustry(
      makePage({ title: '...', h1: '...', h2s: ['...'] }),
    );
    expect(result.industry).toBe('healthcare');
  });
});
```

**Phase 14 additions** — append after the last Phase 13 block (line 359):

```typescript
// ── Phase 14: Education detection ────────────────────────────────────────────
describe('detectIndustry — education', () => {
  it('detects education from EducationalOrganization schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['EducationalOrganization'] }));
    expect(result.industry).toBe('education');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects education from Course schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['Course'] }));
    expect(result.industry).toBe('education');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects education from /kurs/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/kurs/jezyk-angielski-warszawa' }),
    );
    expect(result.industry).toBe('education');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('detects education from keyword signals', async () => {
    const result = await detectIndustry(
      makePage({
        title: 'Szkoła Językowa Warszawa — Kursy Angielskiego i Niemieckiego',
        h1: 'Kurs języka angielskiego Warszawa certyfikat',
        h2s: ['Program nauczania', 'Certyfikaty i akredytacje'],
      }),
    );
    expect(result.industry).toBe('education');
  });
});

// ── Phase 14: Finance detection ───────────────────────────────────────────────
describe('detectIndustry — finance', () => {
  it('detects finance from FinancialService schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['FinancialService'] }));
    expect(result.industry).toBe('finance');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects finance from InsuranceAgency schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['InsuranceAgency'] }));
    expect(result.industry).toBe('finance');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects finance from /doradca-kredytowy/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/doradca-kredytowy/warszawa' }),
    );
    expect(result.industry).toBe('finance');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('detects finance from keyword signals', async () => {
    const result = await detectIndustry(
      makePage({
        title: 'Biuro Rachunkowe Warszawa — Księgowość i Podatki',
        h1: 'Doradca podatkowy Warszawa Mokotów',
        h2s: ['Usługi księgowe', 'Rozliczenia podatkowe'],
      }),
    );
    expect(result.industry).toBe('finance');
  });
});

// ── Phase 14: Local service subtype detection ────────────────────────────────
describe('detectIndustry — local_service subtype', () => {
  it('returns dental subtype for dental keyword page', async () => {
    const result = await detectIndustry(
      makePage({
        structuredDataTypes: ['LocalBusiness'],
        title: 'Gabinet Stomatologiczny Warszawa — Dentysta',
        h1: 'Dentysta Warszawa Mokotów',
      }),
    );
    expect(result.industry).toBe('local_service');
    expect(result.subtype).toBe('dental');
  });

  it('returns salon subtype for salon keyword page', async () => {
    const result = await detectIndustry(
      makePage({
        structuredDataTypes: ['LocalBusiness'],
        title: 'Salon Fryzjerski Kraków — Fryzjer',
        h1: 'Fryzjer Kraków Kazimierz',
      }),
    );
    expect(result.industry).toBe('local_service');
    expect(result.subtype).toBe('salon');
  });

  it('returns plumbing subtype for plumbing keyword page', async () => {
    const result = await detectIndustry(
      makePage({
        structuredDataTypes: ['LocalBusiness'],
        title: 'Hydraulik Gdańsk — Pogotowie Hydrauliczne 24h',
        h1: 'Hydraulik awaryjny Gdańsk',
      }),
    );
    expect(result.industry).toBe('local_service');
    expect(result.subtype).toBe('plumbing');
  });

  it('returns undefined subtype for generic local_service page', async () => {
    const result = await detectIndustry(
      makePage({ structuredDataTypes: ['LocalBusiness'] }),
    );
    expect(result.industry).toBe('local_service');
    expect(result.subtype).toBeUndefined();
  });
});

// ── Phase 14: loadPlaybook smoke tests ───────────────────────────────────────
describe('loadPlaybook — Phase 14 industries', () => {
  it('returns non-null for education', () => {
    expect(loadPlaybook('education')).not.toBeNull();
  });

  it('returns non-null for finance', () => {
    expect(loadPlaybook('finance')).not.toBeNull();
  });
});
```

---

### `tests/unit/vertical-entities.test.ts` (test — MODIFY)

**Analog:** Phase 13 entity test blocks (lines 165–251) are the exact template.

**Current Phase 13 test pattern** (lines 165–185 as template):
```typescript
// ── Phase 13: Healthcare entity extraction ───────────────────────────────────
describe('extractEntities — healthcare', () => {
  it('extracts city and district from clinic page', async () => {
    const page = makePage({ title: '...', h1: '...' });
    const entities = extractEntities(page, 'healthcare') as Record<string, unknown>;
    expect(entities['city']).toBe('Warszawa');
    expect(entities['district']).toBe('Mokotów');
  });

  it('extracts specialization from healthcare page', async () => {
    const page = makePage({ title: '...', h1: '...' });
    const entities = extractEntities(page, 'healthcare') as Record<string, unknown>;
    expect(entities['specialization']).toBeTruthy();
  });
});
```

**Phase 14 additions** — append after line 251:

```typescript
// ── Phase 14: Education entity extraction ────────────────────────────────────
describe('extractEntities — education', () => {
  it('extracts city and district from local school page', () => {
    const page = makePage({
      title: 'Szkoła Językowa Warszawa Mokotów — Kursy Angielskiego',
      h1: 'Kurs angielskiego Warszawa',
    });
    const entities = extractEntities(page, 'education') as Record<string, unknown>;
    expect(entities['city']).toBe('Warszawa');
    expect(entities['district']).toBe('Mokotów');
  });

  it('extracts subjectArea from education page', () => {
    const page = makePage({
      title: 'Kurs Matematyki Kraków — Korepetycje',
      h1: 'Matematyka — korepetycje online i stacjonarnie',
    });
    const entities = extractEntities(page, 'education') as Record<string, unknown>;
    expect(entities['subjectArea']).toBeTruthy();
  });

  it('does not extract city for online education page (no Polish city in text)', () => {
    const page = makePage({
      title: 'Learn English Online — Advanced Course',
      h1: 'Advanced English certification course',
    });
    const entities = extractEntities(page, 'education') as Record<string, unknown>;
    expect(entities['city']).toBeUndefined();
  });
});

// ── Phase 14: Finance entity extraction ──────────────────────────────────────
describe('extractEntities — finance', () => {
  it('extracts city and district from finance page', () => {
    const page = makePage({
      title: 'Doradca Kredytowy Warszawa Mokotów — Kredyty i Hipoteki',
      h1: 'Doradca kredytowy Warszawa',
    });
    const entities = extractEntities(page, 'finance') as Record<string, unknown>;
    expect(entities['city']).toBe('Warszawa');
    expect(entities['district']).toBe('Mokotów');
  });

  it('extracts serviceType from finance page', () => {
    const page = makePage({
      title: 'Biuro Rachunkowe Kraków — Księgowość dla Firm',
      h1: 'Usługi księgowości i podatki Kraków',
    });
    const entities = extractEntities(page, 'finance') as Record<string, unknown>;
    expect(entities['serviceType']).toBeTruthy();
  });

  it('extracts licenseNumber when KNF pattern present', () => {
    const page = makePage({
      bodyText: 'Firma posiada licencję KNF 12345. Działamy zgodnie z przepisami.',
    });
    const entities = extractEntities(page, 'finance') as Record<string, unknown>;
    expect(entities['licenseNumber']).toBeTruthy();
  });
});
```

---

### `tests/unit/action-plan.test.ts` (test — MODIFY)

**Analog:** Phase 13 benchmark injection tests (lines 192–237) — the exact template.

**Current Phase 13 test pattern** (lines 192–209):
```typescript
describe('buildActionPlanPrompt — benchmark injection', () => {
  it('includes benchmark lines when industry has playbook with benchmarks', () => {
    const result = makeFullAnalysisResult({
      industryResult: {
        industry: 'healthcare',
        confidence: 0.95,
        detectedEntities: {},
        location: undefined,
      } as IndustryResult,
    });
    const prompt = buildActionPlanPrompt(result);
    expect(prompt).toContain('Industry benchmarks');
    expect(prompt).toContain('Typical word count: 1400 words');
  });
});
```

**Phase 14 additions** — append after line 237:

```typescript
// ── Phase 14: Benchmark injection for new industries ──────────────────────────
describe('buildActionPlanPrompt — Phase 14 benchmark injection', () => {
  it('includes education benchmark when industry is education', () => {
    const result = makeFullAnalysisResult({
      industryResult: {
        industry: 'education',
        confidence: 0.90,
        detectedEntities: {},
        location: undefined,
      } as IndustryResult,
    });
    const prompt = buildActionPlanPrompt(result);
    expect(prompt).toContain('Industry benchmarks');
    expect(prompt).toContain('Local SEO focus: district + city');
  });

  it('includes finance benchmark when industry is finance', () => {
    const result = makeFullAnalysisResult({
      industryResult: {
        industry: 'finance',
        confidence: 0.90,
        detectedEntities: {},
        location: undefined,
      } as IndustryResult,
    });
    const prompt = buildActionPlanPrompt(result);
    expect(prompt).toContain('Industry benchmarks');
    expect(prompt).toContain('Local SEO focus: district + city');
  });

  it('uses dental subtype playbook benchmarks for dental local_service page', () => {
    const result = makeFullAnalysisResult({
      industryResult: {
        industry: 'local_service',
        subtype: 'dental',
        confidence: 0.95,
        detectedEntities: {},
        location: undefined,
      } as IndustryResult,
    });
    const prompt = buildActionPlanPrompt(result);
    expect(prompt).toContain('Industry benchmarks');
    // DentalPlaybook.benchmarks.avgWordCount = 1100 (distinct from generic LocalServicePlaybook = 1000)
    expect(prompt).toContain('Typical word count: 1100 words');
  });

  it('falls back to generic LocalServicePlaybook for unrecognized subtype', () => {
    const result = makeFullAnalysisResult({
      industryResult: {
        industry: 'local_service',
        subtype: 'auto_repair',
        confidence: 0.95,
        detectedEntities: {},
        location: undefined,
      } as IndustryResult,
    });
    const prompt = buildActionPlanPrompt(result);
    expect(prompt).toContain('Industry benchmarks');
    // LocalServicePlaybook.benchmarks.avgWordCount = 1000
    expect(prompt).toContain('Typical word count: 1000 words');
  });
});
```

---

## Shared Patterns

### Playbook file structure
**Source:** `src/modules/vertical/playbooks/healthcare.ts` (lines 1–39)
**Apply to:** `education.ts`, `finance.ts`, 3 local-service subtype constants
- Single named export, const typed as `IndustryPlaybook`
- One import only: `import type { IndustryPlaybook } from '../types';`
- No async, no side effects, no runtime imports
- `benchmarks?` field always present for new playbooks (Phase 13 established this as convention)

### Entity extraction function signature
**Source:** `src/modules/vertical/entities.ts` (lines 176–190, `extractHealthcareEntities`)
**Apply to:** `extractEducationEntities()`, `extractFinanceEntities()`
- Private (not exported), named `extractXxxEntities`
- Accepts `text: string` only (pre-concatenated by `extractEntities`)
- Returns typed entity interface, not `VerticalEntities`
- Uses `extractCityFromText()` + `extractDistrictFromText()` for local industries (education and finance are both local — use these helpers)
- Spread-based conditional return: `{ ...(city ? { city } : {}) }` pattern

### TypeScript strict-mode entity casting pattern
**Source:** `src/modules/vertical/entities.ts` (existing pattern in tests)
**Apply to:** All new test assertions on entity fields
```typescript
const entities = extractEntities(page, 'education') as Record<string, unknown>;
expect(entities['city']).toBe('Warszawa');
```

### Error logging pattern
**Source:** `src/modules/vertical/detect.ts` (lines 261, 323)
**Apply to:** Any new `catch` blocks in `detect.ts`
```typescript
console.error('[vertical/detect] Claude Haiku classification failed:', err instanceof Error ? err.message : err);
```

### Circular dependency guard
**Source:** `src/modules/action-plan/index.ts` (line 5 comment pattern from Phase 13)
**Apply to:** New import of `LOCAL_SERVICE_SUBTYPES` in `action-plan/index.ts`
- Direction: `action-plan` → `vertical/playbooks/local-service` is safe (one-way)
- Direction: `action-plan` → `vertical/detect` is safe (already exists, line 5)
- Never introduce `vertical/detect` → `action-plan` or `vertical/playbooks` → `action-plan`

---

## No Analog Found

All files in this phase have close analogs in the existing codebase. No files require falling back to RESEARCH.md external patterns.

---

## Metadata

**Analog search scope:** `src/modules/vertical/`, `src/modules/vertical/playbooks/`, `src/modules/action-plan/`, `tests/unit/`
**Files scanned:** 11
**Pattern extraction date:** 2026-06-02

## PATTERN MAPPING COMPLETE
