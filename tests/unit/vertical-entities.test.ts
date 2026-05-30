import { describe, it, expect } from 'vitest';
import { extractEntities, KNOWN_CITIES, KNOWN_DISTRICTS } from '@/modules/vertical/entities';
import type { SanitizedPage } from '@/modules/scraper/types';
import type { RealEstateEntities, HospitalityEntities, LocalServiceEntities, EcommerceEntities } from '@/modules/vertical/types';

function makePage(overrides: Partial<SanitizedPage> = {}): SanitizedPage {
  return {
    url: 'https://example.com',
    fetchedAt: new Date(),
    statusCode: 200,
    title: '',
    metaDescription: '',
    h1: '',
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

describe('KNOWN_CITIES', () => {
  it('includes Warszawa', () => {
    expect(KNOWN_CITIES).toContain('Warszawa');
  });

  it('includes at least 15 cities', () => {
    expect(KNOWN_CITIES.length).toBeGreaterThanOrEqual(15);
  });
});

describe('KNOWN_DISTRICTS', () => {
  it('includes Mokotów', () => {
    expect(KNOWN_DISTRICTS).toContain('Mokotów');
  });

  it('includes at least 14 districts', () => {
    expect(KNOWN_DISTRICTS.length).toBeGreaterThanOrEqual(14);
  });
});

describe('extractEntities — real_estate', () => {
  it('extracts rooms and sqm from Polish title', () => {
    const page = makePage({
      title: 'Apartament 3 pokoje, 78m², Mokotów, Warszawa — na sprzedaż',
      h1: 'Apartament 3 pokoje, 78m², Mokotów, Warszawa',
    });
    const entities = extractEntities(page, 'real_estate') as RealEstateEntities;
    expect(entities.rooms).toBe(3);
    expect(entities.sqm).toBe(78);
    expect(entities.city).toBe('Warszawa');
    expect(entities.district).toBe('Mokotów');
  });

  it('extracts sqm with m2 notation', () => {
    const page = makePage({
      title: 'Mieszkanie 55m2 Kraków',
    });
    const entities = extractEntities(page, 'real_estate') as RealEstateEntities;
    expect(entities.sqm).toBe(55);
    expect(entities.city).toBe('Kraków');
  });

  it('extracts propertyType from text', () => {
    const page = makePage({
      title: 'Apartament na sprzedaż Warszawa',
      h1: 'Apartament 2 pokoje',
    });
    const entities = extractEntities(page, 'real_estate') as RealEstateEntities;
    expect(entities.propertyType).toBeTruthy();
  });

  it('returns empty object fields when no data matches', () => {
    const page = makePage({
      title: 'Generic page with no real estate data',
    });
    const entities = extractEntities(page, 'real_estate') as RealEstateEntities;
    expect(entities.rooms).toBeUndefined();
    expect(entities.sqm).toBeUndefined();
    expect(entities.city).toBeUndefined();
  });
});

describe('extractEntities — hospitality', () => {
  it('extracts city from hospitality page', () => {
    const page = makePage({
      title: 'Hotel w Gdańsku — nocleg i restauracja',
      h1: 'Hotel Gdańsk centrum',
    });
    const entities = extractEntities(page, 'hospitality') as HospitalityEntities;
    expect(entities.city).toBe('Gdańsk');
  });

  it('extracts star rating from Polish notation', () => {
    const page = makePage({
      title: 'Hotel 4 gwiazdki Kraków',
    });
    const entities = extractEntities(page, 'hospitality') as HospitalityEntities;
    expect(entities.starRating).toBe(4);
  });
});

describe('extractEntities — local_service', () => {
  it('extracts serviceType from text', () => {
    const page = makePage({
      title: 'Restauracja Włoska Kraków Kazimierz',
      h1: 'Najlepsza restauracja w Krakowie',
    });
    const entities = extractEntities(page, 'local_service') as LocalServiceEntities;
    expect(entities.serviceType).toBeTruthy();
    expect(entities.city).toBe('Kraków');
  });
});

describe('extractEntities — ecommerce', () => {
  it('extracts productName from page title', () => {
    const page = makePage({
      title: 'Sony WH-1000XM5 — Słuchawki bezprzewodowe',
    });
    const entities = extractEntities(page, 'ecommerce') as EcommerceEntities;
    expect(entities.productName).toBeTruthy();
  });

  it('extracts price from Polish currency notation', () => {
    const page = makePage({
      title: 'Product',
      bodyText: 'Cena: 1299 zł — kupuj teraz',
    });
    const entities = extractEntities(page, 'ecommerce') as EcommerceEntities;
    expect(entities.price).toBeTruthy();
  });
});

describe('extractEntities — unknown industry', () => {
  it('returns empty object for unknown industry', () => {
    const page = makePage({ title: 'Some page' });
    const entities = extractEntities(page, 'unknown');
    expect(entities).toEqual({});
  });
});
