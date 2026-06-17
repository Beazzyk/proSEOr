# Phase 13: Industry Intelligence v2 - Pattern Map

**Mapped:** 2026-06-02
**Files analyzed:** 9 (4 new + 5 modified)
**Analogs found:** 9 / 9

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/modules/vertical/playbooks/healthcare.ts` | config | transform | `src/modules/vertical/playbooks/real-estate.ts` | exact |
| `src/modules/vertical/playbooks/legal-service.ts` | config | transform | `src/modules/vertical/playbooks/real-estate.ts` | exact |
| `src/modules/vertical/playbooks/restaurant.ts` | config | transform | `src/modules/vertical/playbooks/local-service.ts` | exact |
| `src/modules/vertical/playbooks/saas.ts` | config | transform | `src/modules/vertical/playbooks/ecommerce.ts` | role-match |
| `src/modules/vertical/types.ts` | model | transform | `src/modules/vertical/types.ts` (existing) | exact (modify) |
| `src/modules/vertical/detect.ts` | service | request-response | `src/modules/vertical/detect.ts` (existing) | exact (modify) |
| `src/modules/vertical/entities.ts` | service | transform | `src/modules/vertical/entities.ts` (existing) | exact (modify) |
| `src/modules/vertical/index.ts` | config | transform | `src/modules/vertical/index.ts` (existing) | exact (modify) |
| `src/modules/action-plan/index.ts` | service | request-response | `src/modules/action-plan/index.ts` (existing) | exact (modify) |

---

## Pattern Assignments

### `src/modules/vertical/playbooks/healthcare.ts` (config, transform)

**Analog:** `src/modules/vertical/playbooks/real-estate.ts`

**Imports pattern** (line 1):
```typescript
import type { IndustryPlaybook } from '../types';
```

**Core playbook pattern** (lines 1–33 of real-estate.ts):
```typescript
import type { IndustryPlaybook } from '../types';

export const RealEstatePlaybook: IndustryPlaybook = {
  industry: 'real_estate',
  subtypes: ['apartment_listing', 'house_listing', 'commercial', 'land'],
  signals: {
    required: ['city', 'district', 'propertyType'],
    optional: ['rooms', 'sqm', 'floor', 'priceRange'],
  },
  keywordPatterns: [
    '{property_type} {district} {city}',
    // ... 5 more patterns
  ],
  localSeoRequired: true,
  contentSections: [
    'Lokalizacja i komunikacja',
    // ... 4 more sections
  ],
  faqTemplates: [
    'Jak kupić {property_type} w {district}?',
    // ... 4 more templates
  ],
};
```

**New `benchmarks?` field** — not yet in real-estate.ts; add to healthcare.ts as:
```typescript
  benchmarks: {
    avgWordCount: 1400,
    avgFaqCount: 6,
    avgH2Count: 5,
    localSeoRequired: 'district + city',
  },
```

**Key differences from real-estate.ts analog:**
- `industry: 'healthcare'`
- `subtypes`: `['clinic', 'dental', 'specialist', 'hospital', 'pharmacy']`
- `signals.required`: `['city', 'specialization']`
- `signals.optional`: `['district', 'doctorName', 'clinicName', 'certifications']`
- `localSeoRequired: true`
- `benchmarks.localSeoRequired`: `'district + city'` (string, on the optional benchmarks field)
- Add a comment `// localSeoRequired: false` only on SaaS playbook (non-obvious exception)

---

### `src/modules/vertical/playbooks/legal-service.ts` (config, transform)

**Analog:** `src/modules/vertical/playbooks/real-estate.ts`

**Imports pattern** (line 1 of real-estate.ts):
```typescript
import type { IndustryPlaybook } from '../types';
```

**Core playbook pattern:** identical structure to real-estate.ts (shown above). Key differences:
- `industry: 'legal_service'`
- `subtypes`: `['law_firm', 'solo_attorney', 'notary', 'legal_aid']`
- `signals.required`: `['city', 'practiceArea']`
- `signals.optional`: `['district', 'firmName', 'attorneyName']`
- `localSeoRequired: true`
- `benchmarks.avgWordCount: 1200`, `avgFaqCount: 5`, `avgH2Count: 4`, `localSeoRequired: 'district + city'`

---

### `src/modules/vertical/playbooks/restaurant.ts` (config, transform)

**Analog:** `src/modules/vertical/playbooks/local-service.ts`

Restaurant was formerly a subtype of local_service, so local-service.ts is the closest structural match.

**Core playbook pattern** (lines 1–33 of local-service.ts):
```typescript
import type { IndustryPlaybook } from '../types';

export const LocalServicePlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['restaurant', 'dental', 'legal', 'salon', 'medical', 'auto_repair', 'plumbing', 'cleaning'],
  signals: {
    required: ['serviceType', 'city'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    '{serviceType} {city}',
    '{serviceType} {district} {city}',
    'dobry {serviceType} {city}',
    '{serviceType} tanio {city}',
    '{serviceType} opinie {city}',
    '{serviceType} otwarte {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Zakres usług',
    'Lokalizacja i godziny otwarcia',
    'Cennik',
    'Zespół i kwalifikacje',
    'Opinie klientów',
  ],
  faqTemplates: [
    'Gdzie znajdę dobrego {serviceType} w {city}?',
    'Ile kosztuje {serviceType} w {city}?',
    'Jakie godziny otwarcia ma {serviceType}?',
    'Czy {serviceType} przyjmuje bez umówienia?',
    'Jak dojechać do {serviceType} w {district}?',
  ],
};
```

**Key differences from local-service.ts analog:**
- `industry: 'restaurant'`
- `subtypes`: `['fine_dining', 'casual', 'fast_food', 'cafe', 'delivery']`
- `signals.required`: `['city', 'cuisineType']`
- `signals.optional`: `['district', 'restaurantName', 'priceRange', 'openingHours']`
- `localSeoRequired: true`
- `benchmarks.avgWordCount: 800`, `avgFaqCount: 4`, `avgH2Count: 3`, `localSeoRequired: 'city only'`

---

### `src/modules/vertical/playbooks/saas.ts` (config, transform)

**Analog:** `src/modules/vertical/playbooks/ecommerce.ts` (both non-local, product-oriented)

**Core playbook pattern** (lines 1–34 of ecommerce.ts):
```typescript
import type { IndustryPlaybook } from '../types';

export const EcommercePlaybook: IndustryPlaybook = {
  industry: 'ecommerce',
  subtypes: ['product_page', 'category_page', 'brand_page'],
  signals: {
    required: ['productName', 'category'],
    optional: ['brand', 'price', 'sku'],
  },
  keywordPatterns: [ /* 7 patterns */ ],
  localSeoRequired: false,   // <-- same pattern for SaaS
  contentSections: [ /* 5 sections */ ],
  faqTemplates: [ /* 5 templates */ ],
};
```

**Key differences from ecommerce.ts analog:**
- `industry: 'saas'`
- `subtypes`: `['productivity', 'crm', 'analytics', 'hr', 'devtools', 'marketing']`
- `signals.required`: `['productName', 'pricingModel']`
- `signals.optional`: `['integrationCount', 'targetAudience']`
- `localSeoRequired: false` — add comment `// SaaS products are not location-bound`
- `benchmarks.avgWordCount: 2000`, `avgFaqCount: 8`, `avgH2Count: 7`, `localSeoRequired: false`
- English-dominant keyword patterns (vs Polish-dominant for other industries)

---

### `src/modules/vertical/types.ts` (model, transform — MODIFY)

**Analog:** `src/modules/vertical/types.ts` itself (additive extension)

**Current Industry union** (lines 1–10):
```typescript
export type Industry =
  | 'real_estate'
  | 'hospitality'
  | 'local_service'
  | 'ecommerce'
  | 'healthcare' // stub — no playbook in Phase 6
  | 'education' // stub — no playbook in Phase 6
  | 'saas' // stub — no playbook in Phase 6
  | 'finance' // stub — no playbook in Phase 6
  | 'unknown';
```

**Required changes:**
1. Add `'legal_service'` to the union (D-01 — currently missing entirely)
2. Add `'restaurant'` to the union (D-01 — currently missing entirely)
3. Update comments: `// stub — no playbook in Phase 13` on `education` and `finance`
4. Remove stub comment from `healthcare` and `saas` (they get full playbooks)

**Current entity interfaces pattern** (lines 14–45):
```typescript
export interface RealEstateEntities {
  city?: string;
  district?: string;
  propertyType?: string;
  rooms?: number;
  sqm?: number;
  floor?: number;
  priceRange?: string;
}

export interface HospitalityEntities {
  city?: string;
  location?: string;
  starRating?: number;
  amenities?: string[];
  nearbyAttractions?: string[];
}

export interface LocalServiceEntities {
  serviceType?: string;
  city?: string;
  district?: string;
  specializations?: string[];
}

export interface EcommerceEntities {
  productName?: string;
  category?: string;
  brand?: string;
  price?: string;
  sku?: string;
}
```

**Add 4 new interfaces** after `EcommerceEntities` following the exact same pattern:
```typescript
export interface HealthcareEntities {
  city?: string;
  district?: string;
  specialization?: string;
  doctorName?: string;
  clinicName?: string;
  certifications?: string[];
}

export interface LegalServiceEntities {
  city?: string;
  district?: string;
  practiceArea?: string;
  firmName?: string;
  attorneyName?: string;
}

export interface RestaurantEntities {
  city?: string;
  district?: string;
  cuisineType?: string;
  restaurantName?: string;
  priceRange?: string;
  openingHours?: string;
}

export interface SaasEntities {
  productName?: string;
  pricingModel?: string;
  integrationCount?: number;
  targetAudience?: string;
}
```

**Current VerticalEntities union** (lines 47–52):
```typescript
export type VerticalEntities =
  | RealEstateEntities
  | HospitalityEntities
  | LocalServiceEntities
  | EcommerceEntities
  | Record<string, never>;
```

**Updated union** — append 4 new interfaces before the catch-all:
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

**Current IndustryPlaybook interface** (lines 67–78):
```typescript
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
}
```

**Add optional `benchmarks?` field** at the end of the interface:
```typescript
  benchmarks?: {
    avgWordCount: number;
    avgFaqCount: number;
    avgH2Count: number;
    localSeoRequired: string | false; // 'district + city' | 'city only' | false
  };
```

---

### `src/modules/vertical/detect.ts` (service, request-response — MODIFY)

**Analog:** `src/modules/vertical/detect.ts` itself (additive extension)

**Current imports block** (lines 1–9):
```typescript
import Anthropic from '@anthropic-ai/sdk';
import type { SanitizedPage } from '../scraper/types';
import type { AnalysisResult } from '../analyzer/types';
import type { Industry, IndustryResult, IndustryPlaybook } from './types';
import { extractEntities } from './entities';
import { RealEstatePlaybook } from './playbooks/real-estate';
import { HospitalityPlaybook } from './playbooks/hospitality';
import { LocalServicePlaybook } from './playbooks/local-service';
import { EcommercePlaybook } from './playbooks/ecommerce';
```

**Add 4 import lines** after the 4 existing playbook imports:
```typescript
import { HealthcarePlaybook } from './playbooks/healthcare';
import { LegalServicePlaybook } from './playbooks/legal-service';
import { RestaurantPlaybook } from './playbooks/restaurant';
import { SaasPlaybook } from './playbooks/saas';
```

**Current SCHEMA_INDUSTRY_MAP** (lines 33–57):
```typescript
const SCHEMA_INDUSTRY_MAP: Record<string, Industry> = {
  // Real estate
  Apartment: 'real_estate',
  RealEstateListing: 'real_estate',
  House: 'real_estate',
  ApartmentComplex: 'real_estate',
  // Hospitality
  Hotel: 'hospitality',
  LodgingBusiness: 'hospitality',
  BedAndBreakfast: 'hospitality',
  Resort: 'hospitality',
  VacationRental: 'hospitality',
  // Local service
  Restaurant: 'local_service',         // CHANGE to 'restaurant'
  LocalBusiness: 'local_service',
  MedicalBusiness: 'local_service',    // CHANGE to 'healthcare'
  LegalService: 'local_service',       // CHANGE to 'legal_service'
  HomeAndConstructionBusiness: 'local_service',
  HealthAndBeautyBusiness: 'local_service',
  AutoRepair: 'local_service',
  // Ecommerce
  Product: 'ecommerce',
  ProductGroup: 'ecommerce',
  Offer: 'ecommerce',
};
```

**Required changes to SCHEMA_INDUSTRY_MAP:**
- `Restaurant: 'local_service'` → `Restaurant: 'restaurant'`
- `MedicalBusiness: 'local_service'` → `MedicalBusiness: 'healthcare'`
- `LegalService: 'local_service'` → `LegalService: 'legal_service'`
- Add new entries: `MedicalClinic`, `Physician`, `Hospital`, `Dentist` → `'healthcare'`
- Add new entries: `Attorney`, `Notary` → `'legal_service'`
- Add new entries: `FoodEstablishment`, `CafeOrCoffeeShop`, `FastFoodRestaurant` → `'restaurant'`
- Add new entries: `SoftwareApplication`, `WebApplication` → `'saas'`

**Current URL_SLUG_PATTERNS** (lines 59–63):
```typescript
const URL_SLUG_PATTERNS: Array<{ pattern: RegExp; industry: Industry }> = [
  { pattern: /\/apartament|\/mieszkanie|\/dom-na-sprzedaz|\/nieruchomosc/, industry: 'real_estate' },
  { pattern: /\/hotel|\/nocleg|\/pensjonat/, industry: 'hospitality' },
  { pattern: /\/sklep|\/produkt|\/kategoria/, industry: 'ecommerce' },
];
```

**Add 4 new entries** (use `|` alternation per industry — see existing hospitality pattern):
```typescript
  { pattern: /\/klinika|\/gabinet-lekarski|\/przychodnia/, industry: 'healthcare' },
  { pattern: /\/kancelaria|\/prawnik|\/adwokat/, industry: 'legal_service' },
  { pattern: /\/restauracja|\/menu|\/rezerwacja-stolika/, industry: 'restaurant' },
  { pattern: /\/pricing|\/features|\/integrations/, industry: 'saas' },
```

**Current keyword constants** (lines 65–68):
```typescript
const RE_KEYWORDS = ['apartament', 'mieszkanie', 'pokoje', 'nieruchomość', 'wynajem', 'sprzedaż', 'm²', 'metraż'];
const HOSPITALITY_KEYWORDS = ['hotel', 'nocleg', 'pokój', 'rezerwacja', 'nocować', 'agroturystyka', 'pension', 'hostel'];
const ECOMMERCE_KEYWORDS = ['kup teraz', 'dodaj do koszyka', 'cena', 'sklep', 'produkt', 'zamów', 'dostawa'];
const LOCAL_KEYWORDS = ['restauracja', 'usługi', 'gabinet', 'klinika', 'serwis', 'fryzjer', 'dentysta', 'prawnik'];
```

**Add 4 new keyword arrays** after line 68 (same declaration pattern):
```typescript
const HEALTHCARE_KEYWORDS = [
  'klinika', 'przychodnia', 'gabinet', 'lekarz', 'dentysta', 'stomatolog',
  'specjalista', 'wizyta', 'konsultacja', 'NFZ', 'prywatny', 'ortopeda',
  'kardiolog', 'ginekolog', 'pediatra', 'chirurg', 'neurolog', 'dermatolog',
  'clinic', 'doctor', 'physician', 'medical', 'healthcare', 'appointment',
];
const LEGAL_KEYWORDS = [
  'kancelaria', 'prawnik', 'adwokat', 'radca', 'notariusz', 'prawny',
  'porady prawne', 'obsługa prawna', 'prawo', 'sprawa sądowa', 'umowa',
  'odszkodowanie', 'alimenty', 'rozwód',
  'law firm', 'attorney', 'lawyer', 'legal', 'counsel', 'litigation',
];
const RESTAURANT_KEYWORDS = [
  'restauracja', 'menu', 'dania', 'kuchnia', 'rezerwacja', 'stolik',
  'zamów jedzenie', 'dostawa jedzenia', 'pizza', 'sushi', 'bistro', 'kawiarnia',
  'czynne', 'godziny otwarcia restauracji', 'opinie restauracji',
  'restaurant', 'cuisine', 'reservation', 'dining', 'food delivery',
];
const SAAS_KEYWORDS = [
  'oprogramowanie', 'aplikacja', 'platforma', 'abonament', 'plan cenowy',
  'integracje', 'API', 'bezpłatna wersja próbna', 'demo', 'funkcje',
  'software', 'pricing', 'features', 'integrations', 'free trial',
  'saas', 'platform', 'subscription', 'enterprise', 'api', 'dashboard',
  'onboarding', 'workflow', 'automation',
];
```

**Current KEYWORD_SETS array in classifyByHeuristics** (lines 141–146):
```typescript
const KEYWORD_SETS: Array<{ keywords: string[]; industry: Industry }> = [
  { keywords: RE_KEYWORDS, industry: 'real_estate' },
  { keywords: HOSPITALITY_KEYWORDS, industry: 'hospitality' },
  { keywords: ECOMMERCE_KEYWORDS, industry: 'ecommerce' },
  { keywords: LOCAL_KEYWORDS, industry: 'local_service' },
];
```

**Append 4 new entries** (same object shape):
```typescript
  { keywords: HEALTHCARE_KEYWORDS, industry: 'healthcare' },
  { keywords: LEGAL_KEYWORDS, industry: 'legal_service' },
  { keywords: RESTAURANT_KEYWORDS, industry: 'restaurant' },
  { keywords: SAAS_KEYWORDS, industry: 'saas' },
```

**Current PLAYBOOK_MAP** (lines 72–77):
```typescript
const PLAYBOOK_MAP: Partial<Record<Industry, IndustryPlaybook>> = {
  real_estate: RealEstatePlaybook,
  hospitality: HospitalityPlaybook,
  local_service: LocalServicePlaybook,
  ecommerce: EcommercePlaybook,
};
```

**Add 4 new entries** (same key: value pattern):
```typescript
  healthcare: HealthcarePlaybook,
  legal_service: LegalServicePlaybook,
  restaurant: RestaurantPlaybook,
  saas: SaasPlaybook,
```

**Current Haiku prompt and validIndustries** (lines 169–181):
```typescript
const prompt = `Classify in one word: real_estate, hospitality, local_service, ecommerce, or unknown. Title: ${(page.title ?? '').slice(0, 100)} H1: ${(page.h1 ?? '').slice(0, 100)}`;
// ...
const validIndustries: Industry[] = ['real_estate', 'hospitality', 'local_service', 'ecommerce', 'unknown'];
```

**Updated prompt and validIndustries:**
```typescript
const prompt = `Classify in one word: real_estate, hospitality, local_service, ecommerce, healthcare, legal_service, restaurant, saas, or unknown. Title: ${(page.title ?? '').slice(0, 100)} H1: ${(page.h1 ?? '').slice(0, 100)}`;
// ...
const validIndustries: Industry[] = [
  'real_estate', 'hospitality', 'local_service', 'ecommerce',
  'healthcare', 'legal_service', 'restaurant', 'saas',
  'unknown',
];
```

---

### `src/modules/vertical/entities.ts` (service, transform — MODIFY)

**Analog:** `src/modules/vertical/entities.ts` itself (additive extension)

**Current imports block** (lines 1–9):
```typescript
import type { SanitizedPage } from '../scraper/types';
import type {
  Industry,
  VerticalEntities,
  RealEstateEntities,
  HospitalityEntities,
  LocalServiceEntities,
  EcommerceEntities,
} from './types';
```

**Add 4 new type imports** to the existing import block:
```typescript
  HealthcareEntities,
  LegalServiceEntities,
  RestaurantEntities,
  SaasEntities,
```

**Extraction function pattern** (lines 80–122, `extractRealEstateEntities` as template):
```typescript
function extractRealEstateEntities(text: string, url: string): RealEstateEntities {
  const result: RealEstateEntities = {};

  // Extract rooms — "3 pokoje" or "3 rooms"
  const roomsMatch = /(\d+)\s*pokoje?[,\s]/i.exec(text) ?? /(\d+)\s*room/i.exec(text);
  if (roomsMatch?.[1]) result.rooms = parseInt(roomsMatch[1], 10);

  // Extract city from dictionary
  const city = extractCityFromText(text);
  if (city) result.city = city;

  // Extract district from dictionary
  const district = extractDistrictFromText(text);
  if (district) result.district = district;

  return result;
}
```

**Pattern for new extraction functions** — each follows: `function extract*Entities(text: string): *Entities`, creates typed result object, uses `extractCityFromText()` / `extractDistrictFromText()` helpers, applies regex patterns for domain-specific fields, returns typed result. SaaS is the exception: do NOT call `extractCityFromText()` or `extractDistrictFromText()`.

**Healthcare extraction approach:**
```typescript
function extractHealthcareEntities(text: string): HealthcareEntities {
  const result: HealthcareEntities = {};

  // Extract specialization from medical specialty keywords
  const SPECIALIZATIONS = ['ortopeda', 'dentysta', 'stomatolog', 'kardiolog',
    'ginekolog', 'pediatra', 'chirurg', 'neurolog', 'dermatolog', 'psychiatra'];
  const textLower = text.toLowerCase();
  for (const spec of SPECIALIZATIONS) {
    if (textLower.includes(spec)) {
      result.specialization = spec.charAt(0).toUpperCase() + spec.slice(1);
      break;
    }
  }

  const city = extractCityFromText(text);
  if (city) result.city = city;

  const district = extractDistrictFromText(text);
  if (district) result.district = district;

  // Clinic name extraction — pattern: capitalized words before "klinika" or after "klinika"
  const clinicMatch = /(?:klinika|przychodnia)\s+([A-ZŁÓŚĄĘŹŻĆŃ][a-złóśąęźżćń]+)/i.exec(text)
    ?? /([A-ZŁÓŚĄĘŹŻĆŃ][a-złóśąęźżćń]+)\s+(?:klinika|przychodnia)/i.exec(text);
  if (clinicMatch?.[1]) result.clinicName = clinicMatch[1];

  return result;
}
```

**SaaS extraction approach** (no city/district — critical difference):
```typescript
function extractSaasEntities(text: string): SaasEntities {
  const result: SaasEntities = {};

  // Pricing model detection
  const textLower = text.toLowerCase();
  if (textLower.includes('freemium') || textLower.includes('free tier')) {
    result.pricingModel = 'freemium';
  } else if (textLower.includes('annual') || textLower.includes('yearly')) {
    result.pricingModel = 'annual';
  } else if (textLower.includes('monthly') || textLower.includes('miesięczn')) {
    result.pricingModel = 'monthly';
  }

  // Integration count — "X integrations" or "X integracji"
  const intMatch = /(\d+)\s*(?:integrations?|integracji)/i.exec(text);
  if (intMatch?.[1]) result.integrationCount = parseInt(intMatch[1], 10);

  // Target audience
  if (textLower.includes('enterprise')) result.targetAudience = 'enterprise';
  else if (textLower.includes('smb') || textLower.includes('small business')) result.targetAudience = 'SMB';
  else if (textLower.includes('developer') || textLower.includes('api')) result.targetAudience = 'developers';

  return result;
  // NOTE: No extractCityFromText() call — SaaS is not location-bound
}
```

**Current `extractEntities` switch** (lines 172–187):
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
    default:
      return {};
  }
}
```

**Add 4 new cases before `default`** (same `case 'x': return extract*()` pattern):
```typescript
    case 'healthcare':
      return extractHealthcareEntities(text);
    case 'legal_service':
      return extractLegalServiceEntities(text);
    case 'restaurant':
      return extractRestaurantEntities(text);
    case 'saas':
      return extractSaasEntities(text);
```

---

### `src/modules/vertical/index.ts` (config, transform — MODIFY)

**Analog:** `src/modules/vertical/index.ts` itself (additive extension)

**Current exports** (lines 1–13):
```typescript
export { detectIndustry, loadPlaybook } from './detect';
export { extractEntities } from './entities';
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
} from './types';
```

**Add 4 new type exports** to the existing `export type { ... } from './types'` block:
```typescript
  HealthcareEntities,
  LegalServiceEntities,
  RestaurantEntities,
  SaasEntities,
```

---

### `src/modules/action-plan/index.ts` (service, request-response — MODIFY)

**Analog:** `src/modules/action-plan/index.ts` itself (additive injection)

**Current imports** (lines 1–4):
```typescript
import Anthropic from '@anthropic-ai/sdk';
import { ActionPlanSchema, type ActionPlan } from './types';
import { AiOutputError } from '../ai/types';
import type { FullAnalysisResult } from '../analysis/types';
```

**Add one import line** after line 4:
```typescript
import { loadPlaybook } from '../vertical/detect';
```

**Current Industry Context section in `buildActionPlanPrompt`** (lines 122–126):
```typescript
  // Industry context — system-detected (outside fence)
  if (result.industryResult && result.industryResult.industry !== 'unknown') {
    lines.push(`## Industry: ${result.industryResult.industry} (confidence: ${result.industryResult.confidence.toFixed(2)})`);
    lines.push('');
  }
```

**Replace with benchmark-enriched version** — insert between the industry line push and the empty string push:
```typescript
  // Industry context — system-detected (outside fence)
  if (result.industryResult && result.industryResult.industry !== 'unknown') {
    lines.push(`## Industry: ${result.industryResult.industry} (confidence: ${result.industryResult.confidence.toFixed(2)})`);

    // Benchmark data is hardcoded TypeScript constants — safe outside untrusted fence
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

---

### `src/modules/vertical/playbooks/local-service.ts` (config, transform — MODIFY)

**Analog:** `src/modules/vertical/playbooks/local-service.ts` itself (line deletion)

**Current subtypes array** (line 5):
```typescript
  subtypes: ['restaurant', 'dental', 'legal', 'salon', 'medical', 'auto_repair', 'plumbing', 'cleaning'],
```

**Updated subtypes array** — remove `'restaurant'` and `'legal'`:
```typescript
  subtypes: ['dental', 'salon', 'medical', 'auto_repair', 'plumbing', 'cleaning'],
```

---

## Shared Patterns

### Playbook file structure
**Source:** `src/modules/vertical/playbooks/real-estate.ts` (lines 1–33)
**Apply to:** All 4 new playbook files
- Single named export, const typed as `IndustryPlaybook`
- One import only: `import type { IndustryPlaybook } from '../types';`
- No async, no side effects, no runtime imports

### Entity extraction function signature
**Source:** `src/modules/vertical/entities.ts` (lines 80, 124, 137, 158)
**Apply to:** All 4 new `extract*Entities()` functions
- Private (not exported), named `extractXxxEntities`
- Accepts `text: string` as first parameter (pre-concatenated by `extractEntities`)
- Returns typed entity interface, not `VerticalEntities`
- Uses `extractCityFromText()` + `extractDistrictFromText()` helpers for local industries
- SaaS exception: omit both city/district helper calls

### TypeScript strict-mode entity casting pattern
**Source:** `src/modules/vertical/detect.ts` (lines 271–274)
**Apply to:** Any code that reads entity fields dynamically
```typescript
const e = entities as Record<string, unknown>;
if (typeof e['city'] === 'string') city = e['city'];
```

### Error logging pattern
**Source:** `src/modules/vertical/detect.ts` (lines 191, 253)
**Apply to:** Any new `catch` blocks added
```typescript
console.error('[vertical/detect] Claude Haiku classification failed:', err instanceof Error ? err.message : err);
```

### Circular dependency guard
**Source:** `src/modules/vertical/detect.ts` (line 11 comment)
**Apply to:** Any new import in `action-plan/index.ts`
```typescript
// NOTE: Do NOT import callClaude from '../ai/index' — creates a circular dependency.
```
Direction: `action-plan` → `vertical/detect` is safe (one-way). Never introduce `vertical/detect` → `action-plan`.

---

## No Analog Found

All files in this phase have close analogs in the existing codebase. No files require falling back to RESEARCH.md external patterns.

---

## Metadata

**Analog search scope:** `src/modules/vertical/`, `src/modules/action-plan/`, `tests/unit/`
**Files scanned:** 11
**Pattern extraction date:** 2026-06-02
