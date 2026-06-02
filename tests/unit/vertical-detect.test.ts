import { describe, it, expect, vi } from 'vitest';
import { detectIndustry, loadPlaybook } from '@/modules/vertical/detect';
import type { SanitizedPage } from '@/modules/scraper/types';

vi.mock('@anthropic-ai/sdk', () => {
  class MockAnthropic {
    messages = {
      create: vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: 'unknown' }],
      }),
    };
  }
  return { default: MockAnthropic };
});

function makePage(overrides: Partial<SanitizedPage> = {}): SanitizedPage {
  return {
    url: 'https://example.com',
    fetchedAt: new Date(),
    statusCode: 200,
    title: 'Generic Page',
    metaDescription: '',
    h1: 'Generic Page',
    h1Count: 1,
    h2s: [],
    h3s: [],
    bodyText: '',
    wordCount: 0,
    isLikelyJsRendered: false,
    images: { total: 0, missingAlt: 0, emptyAlt: 0, withoutDimensions: 0, withGenericFilenames: 0 },
    canonical: 'https://example.com',
    hasViewport: true,
    langAttr: 'pl',
    robotsNoindex: false,
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    ogUrl: 'https://example.com',
    ogType: '',
    structuredDataTypes: [],
    publishedTime: '',
    authorName: '',
    lcpImageHasLazy: false,
    lcpImageHasFetchPriority: false,
    hasPreloadImage: false,
    internalLinks: 5,
    externalLinks: 2,
    linksWithoutAnchorText: 0,
    isWordPress: false,
    wordPressSeoPlugin: 'none' as const,
    ...overrides,
  };
}

describe('detectIndustry — Tier 1: schema.org types', () => {
  it('detects real_estate from Apartment schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['Apartment'] }));
    expect(result.industry).toBe('real_estate');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects real_estate from full URL schema type', async () => {
    const result = await detectIndustry(
      makePage({ structuredDataTypes: ['https://schema.org/Apartment'] }),
    );
    expect(result.industry).toBe('real_estate');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects hospitality from Hotel schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['Hotel'] }));
    expect(result.industry).toBe('hospitality');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects local_service from LocalBusiness schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['LocalBusiness'] }));
    expect(result.industry).toBe('local_service');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects ecommerce from Product schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['Product'] }));
    expect(result.industry).toBe('ecommerce');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });
});

describe('detectIndustry — Tier 2: URL slug patterns', () => {
  it('detects real_estate from /apartament/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/apartament/mokotow-warszawa' }),
    );
    expect(result.industry).toBe('real_estate');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('detects real_estate from /mieszkanie/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/mieszkanie/3-pokoje-krakow' }),
    );
    expect(result.industry).toBe('real_estate');
  });

  it('detects hospitality from /hotel/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/hotel/krakow-centrum' }),
    );
    expect(result.industry).toBe('hospitality');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('detects ecommerce from /sklep/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/sklep/elektronika' }),
    );
    expect(result.industry).toBe('ecommerce');
  });
});

describe('detectIndustry — Tier 3: ogType', () => {
  it('detects ecommerce from ogType=product', async () => {
    const result = await detectIndustry(
      makePage({ ogType: 'product' }),
    );
    expect(result.industry).toBe('ecommerce');
    expect(result.confidence).toBeGreaterThanOrEqual(0.75);
  });

  it('detects ecommerce from ogType=product.item', async () => {
    const result = await detectIndustry(
      makePage({ ogType: 'product.item' }),
    );
    expect(result.industry).toBe('ecommerce');
  });
});

describe('detectIndustry — Tier 4: keyword heuristics', () => {
  it('detects real_estate from keyword signals in title + h1', async () => {
    const result = await detectIndustry(
      makePage({
        title: 'Apartament na sprzedaż Warszawa',
        h1: 'Mieszkanie 3 pokoje wynajem',
        h2s: ['Metraż i cena', 'Lokalizacja'],
      }),
    );
    expect(result.industry).toBe('real_estate');
  });

  it('detects hospitality from keyword signals', async () => {
    const result = await detectIndustry(
      makePage({
        title: 'Hotel nocleg Kraków centrum',
        h1: 'Rezerwacja pokoju hotelowego',
      }),
    );
    expect(result.industry).toBe('hospitality');
  });
});

describe('detectIndustry — unknown/low-confidence pages', () => {
  it('returns confidence < 0.6 for generic page with no industry signals', async () => {
    const result = await detectIndustry(makePage());
    expect(result.confidence).toBeLessThan(0.6);
  });

  it('returns unknown industry for generic page', async () => {
    const result = await detectIndustry(makePage());
    expect(result.industry).toBe('unknown');
  });
});

describe('detectIndustry — result structure', () => {
  it('result includes detectedEntities', async () => {
    const result = await detectIndustry(
      makePage({ structuredDataTypes: ['Apartment'] }),
    );
    expect(result.detectedEntities).toBeDefined();
  });

  it('result includes confidence as 0-1 scale', async () => {
    const result = await detectIndustry(
      makePage({ structuredDataTypes: ['Hotel'] }),
    );
    expect(result.confidence).toBeGreaterThan(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  it('does not throw for any input', async () => {
    await expect(detectIndustry(makePage({
      title: undefined as unknown as string,
      h1: undefined as unknown as string,
      url: 'https://example.com',
    }))).resolves.not.toThrow();
  });
});

// ── Phase 13: Healthcare detection ──────────────────────────────────────────
describe('detectIndustry — healthcare', () => {
  it('detects healthcare from MedicalClinic schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['MedicalClinic'] }));
    expect(result.industry).toBe('healthcare');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('detects healthcare from Physician schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['Physician'] }));
    expect(result.industry).toBe('healthcare');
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
      makePage({
        title: 'Klinika Ortopedyczna Warszawa — Prywatny Ortopeda',
        h1: 'Specjalista ortopeda Warszawa Mokotów',
        h2s: ['Zakres specjalizacji', 'Godziny przyjęć'],
      }),
    );
    expect(result.industry).toBe('healthcare');
  });
});

// ── Phase 13: Legal service detection ───────────────────────────────────────
describe('detectIndustry — legal_service', () => {
  it('detects legal_service from LegalService schema type (not local_service)', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['LegalService'] }));
    expect(result.industry).toBe('legal_service');
    expect(result.industry).not.toBe('local_service');
  });

  it('detects legal_service from Attorney schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['Attorney'] }));
    expect(result.industry).toBe('legal_service');
  });

  it('detects legal_service from /kancelaria/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/kancelaria/prawo-rodzinne-warszawa' }),
    );
    expect(result.industry).toBe('legal_service');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('detects legal_service from keyword signals', async () => {
    const result = await detectIndustry(
      makePage({
        title: 'Kancelaria Adwokacka Warszawa — Adwokat Kowalski',
        h1: 'Adwokat prawo rodzinne Warszawa',
        h2s: ['Zakres usług prawnych', 'Kontakt z kancelarią'],
      }),
    );
    expect(result.industry).toBe('legal_service');
  });
});

// ── Phase 13: Restaurant detection ──────────────────────────────────────────
describe('detectIndustry — restaurant', () => {
  it('detects restaurant from Restaurant schema type (not local_service)', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['Restaurant'] }));
    expect(result.industry).toBe('restaurant');
    expect(result.industry).not.toBe('local_service');
  });

  it('detects restaurant from FoodEstablishment schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['FoodEstablishment'] }));
    expect(result.industry).toBe('restaurant');
  });

  it('detects restaurant from /restauracja/ URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/restauracja/menu-krakowski' }),
    );
    expect(result.industry).toBe('restaurant');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('detects restaurant from keyword signals', async () => {
    const result = await detectIndustry(
      makePage({
        title: 'Restauracja Włoska Kraków — Menu i Rezerwacje',
        h1: 'Najlepsza kuchnia włoska w Krakowie',
        h2s: ['Nasze dania', 'Rezerwacja stolika'],
      }),
    );
    expect(result.industry).toBe('restaurant');
  });
});

// ── Phase 13: SaaS detection ─────────────────────────────────────────────────
describe('detectIndustry — saas', () => {
  it('detects saas from SoftwareApplication schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['SoftwareApplication'] }));
    expect(result.industry).toBe('saas');
  });

  it('detects saas from WebApplication schema type', async () => {
    const result = await detectIndustry(makePage({ structuredDataTypes: ['WebApplication'] }));
    expect(result.industry).toBe('saas');
  });

  it('detects saas from /pricing URL slug', async () => {
    const result = await detectIndustry(
      makePage({ url: 'https://example.com/pricing' }),
    );
    expect(result.industry).toBe('saas');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
  });

  it('detects saas from keyword signals', async () => {
    const result = await detectIndustry(
      makePage({
        title: 'ProjectManager SaaS — Free Trial | Features | Pricing',
        h1: 'The best project management platform',
        h2s: ['Pricing plans', 'Integrations', 'Free trial'],
      }),
    );
    expect(result.industry).toBe('saas');
  });
});

// ── Phase 13: loadPlaybook smoke tests ───────────────────────────────────────
describe('loadPlaybook — new industries', () => {
  it('returns non-null for healthcare', () => {
    expect(loadPlaybook('healthcare')).not.toBeNull();
  });

  it('returns non-null for legal_service', () => {
    expect(loadPlaybook('legal_service')).not.toBeNull();
  });

  it('returns non-null for restaurant', () => {
    expect(loadPlaybook('restaurant')).not.toBeNull();
  });

  it('returns non-null for saas', () => {
    expect(loadPlaybook('saas')).not.toBeNull();
  });
});

// ── Phase 13: LocalServicePlaybook subtype regression ────────────────────────
describe('LocalServicePlaybook — subtypes cleanup', () => {
  it('does not list restaurant as a subtype (promoted to first-class type)', () => {
    const playbook = loadPlaybook('local_service');
    expect(playbook?.subtypes).not.toContain('restaurant');
  });

  it('does not list legal as a subtype (promoted to first-class type as legal_service)', () => {
    const playbook = loadPlaybook('local_service');
    expect(playbook?.subtypes).not.toContain('legal');
  });
});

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
