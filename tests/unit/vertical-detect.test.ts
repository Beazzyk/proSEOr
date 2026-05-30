import { describe, it, expect, vi } from 'vitest';
import { detectIndustry } from '@/modules/vertical/detect';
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
