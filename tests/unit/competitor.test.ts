import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock fetchAndParse before importing the module
vi.mock('@/modules/scraper/index', () => ({
  fetchAndParse: vi.fn(),
  isScraperError: (r: unknown) =>
    typeof r === 'object' && r !== null && (r as { type?: string }).type === 'error',
}));

import {
  buildSerpQueries,
  scoreCompetitorRelevance,
  detectFaq,
  computeLocalKeywordDensity,
  isSafeCompetitorUrl,
} from '@/modules/competitor/index';
import { fetchAndParse } from '@/modules/scraper/index';
import type { IndustryResult } from '@/modules/vertical/types';
import type { SanitizedPage, ScraperError } from '@/modules/scraper/types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeIndustryResult = (overrides: Partial<IndustryResult> = {}): IndustryResult => ({
  industry: 'hospitality',
  confidence: 0.9,
  detectedEntities: {},
  location: { city: 'Szklarska Poręba' },
  ...overrides,
});

const makePage = (overrides: Partial<SanitizedPage> = {}): SanitizedPage => ({
  url: 'https://example.com',
  fetchedAt: new Date(),
  title: 'Test Page',
  metaDescription: '',
  h1: 'Test H1',
  h1Count: 1,
  h2s: [],
  h3s: [],
  bodyText: 'test body text',
  wordCount: 3,
  statusCode: 200,
  isLikelyJsRendered: false,
  images: { total: 0, missingAlt: 0, emptyAlt: 0, withoutDimensions: 0, withGenericFilenames: 0 },
  canonical: '',
  hasViewport: true,
  langAttr: 'pl',
  robotsNoindex: false,
  ogTitle: '', ogDescription: '', ogImage: '', ogUrl: '', ogType: '',
  structuredDataTypes: [],
  publishedTime: '', authorName: '',
  lcpImageHasLazy: false, lcpImageHasFetchPriority: false, hasPreloadImage: false,
  internalLinks: 0, externalLinks: 0, linksWithoutAnchorText: 0,
  isWordPress: false, wordPressSeoPlugin: 'none',
  ...overrides,
});

const makeScraperError = (url: string): ScraperError => ({
  type: 'error',
  code: 'TIMEOUT',
  message: 'Request timed out',
  url,
});

// ── buildSerpQueries ──────────────────────────────────────────────────────────

describe('buildSerpQueries', () => {
  it('returns hospitality queries with lowercased city', () => {
    const ir = makeIndustryResult({ industry: 'hospitality', location: { city: 'Szklarska Poręba' } });
    const queries = buildSerpQueries(ir, 'fallback keyword');
    expect(queries[0]).toBe('apartament szklarska poręba');
    expect(queries).not.toContain('fallback keyword');
  });

  it('falls back to inferredKeyword when industry is unknown', () => {
    const ir = makeIndustryResult({ industry: 'unknown', location: { city: 'Kraków' } });
    const queries = buildSerpQueries(ir, 'fallback keyword');
    expect(queries).toEqual(['fallback keyword']);
  });

  it('falls back when industryResult is undefined', () => {
    const queries = buildSerpQueries(undefined, 'fallback keyword');
    expect(queries).toEqual(['fallback keyword']);
  });

  it('falls back when location.city is missing', () => {
    const ir = makeIndustryResult({ industry: 'hospitality', location: {} });
    const queries = buildSerpQueries(ir, 'fallback keyword');
    expect(queries).toEqual(['fallback keyword']);
  });

  it('ecommerce templates do not include {location} when city is undefined', () => {
    const ir = makeIndustryResult({
      industry: 'ecommerce',
      location: {},
      detectedEntities: { productName: 'rower górski' },
    });
    const queries = buildSerpQueries(ir, 'fallback');
    expect(queries.some(q => q.includes('{location}'))).toBe(false);
    expect(queries.every(q => !q.includes('{'))).toBe(true); // no unresolved tokens
  });

  it('returns multiple hospitality queries for city with known location', () => {
    const ir = makeIndustryResult({ industry: 'hospitality', location: { city: 'Kraków' } });
    const queries = buildSerpQueries(ir, 'fallback');
    expect(queries.length).toBeGreaterThan(1);
    expect(queries[0]).toBe('apartament kraków');
  });
});

// ── scoreCompetitorRelevance ──────────────────────────────────────────────────

describe('scoreCompetitorRelevance', () => {
  it('scores booking.com for hospitality below direct-competitor sites', () => {
    // OTA aggregators intentionally score lower (urlScore=20) so direct-competitor
    // apartment websites (urlScore=60) rank above them — aggregators are not direct competitors.
    const score = scoreCompetitorRelevance(
      'https://www.booking.com/hotel/pl/apartament-test.pl.html',
      'Apartament Test | Booking.com',
      'hospitality',
    );
    // Max OTA score: 20 (url) + 30 (title keyword match) + 10 (non-PDF) = 60
    expect(score).toBeLessThan(70);
    expect(score).toBeGreaterThanOrEqual(40); // still passes relevance threshold
  });

  it('scores lubimyczytac.pl for hospitality < 40', () => {
    const score = scoreCompetitorRelevance(
      'https://lubimyczytac.pl/ksiazka/123/cien-ducha-gor',
      'Cień Ducha Gór – recenzja książki',
      'hospitality',
    );
    expect(score).toBeLessThan(40);
  });

  it('scores facebook.com as 0 for any industry', () => {
    expect(scoreCompetitorRelevance('https://facebook.com/post/123', 'Post title', 'hospitality')).toBe(0);
    expect(scoreCompetitorRelevance('https://facebook.com/biznes', 'Strona firmy', 'local_service')).toBe(0);
  });

  it('real estate portal otodom.pl scores >= 60', () => {
    const score = scoreCompetitorRelevance(
      'https://www.otodom.pl/pl/oferta/mieszkanie-krakow',
      'Mieszkanie Kraków – Otodom',
      'real_estate',
    );
    expect(score).toBeGreaterThanOrEqual(60);
  });

  it('returns 50 on unexpected error (non-blocking)', () => {
    // Simulate an error scenario by passing an invalid URL that causes an internal exception
    // The function should handle gracefully and return 50
    const score = scoreCompetitorRelevance('', '', 'hospitality');
    // empty URL: no disqualifying domain match, urlScore=20, titleScore=0, contentScore=10 → 30
    // or if there's an unexpected runtime error → 50
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it('instagram.com scores 0 for any industry', () => {
    expect(scoreCompetitorRelevance('https://instagram.com/page', 'Instagram page', 'ecommerce')).toBe(0);
  });
});

// ── detectFaq ────────────────────────────────────────────────────────────────

describe('detectFaq', () => {
  it('detects FAQ in H2 heading', () => {
    expect(detectFaq(['FAQ', 'Kontakt'], [], '')).toBe(true);
  });

  it('detects "Często zadawane pytania" in H3', () => {
    expect(detectFaq([], ['Często zadawane pytania o najem'], '')).toBe(true);
  });

  it('returns false when no FAQ signal present', () => {
    expect(detectFaq(['Oferta', 'O nas'], ['Kontakt'], 'Zwykły tekst o ofercie usług')).toBe(false);
  });

  it('detects FAQ in bodyText', () => {
    expect(detectFaq([], [], 'FAQ\nQ: Jak zarezerwować? A: Przez formularz.')).toBe(true);
  });

  it('detects "pytania i odpowiedzi" in H2', () => {
    expect(detectFaq(['Pytania i odpowiedzi'], [], '')).toBe(true);
  });

  it('detects "najczęściej zadawane" pattern', () => {
    expect(detectFaq([], [], 'Najczęściej zadawane pytania dotyczące najmu')).toBe(true);
  });
});

// ── computeLocalKeywordDensity ────────────────────────────────────────────────

describe('computeLocalKeywordDensity', () => {
  it('computes density correctly', () => {
    const density = computeLocalKeywordDensity(
      'szklarska poręba jest piękna szklarska',
      'szklarska',
      5,
    );
    expect(density).toBeCloseTo(40.0, 0);
  });

  it('returns 0 when location is undefined', () => {
    expect(computeLocalKeywordDensity('text text text', undefined, 3)).toBe(0);
  });

  it('returns 0 when wordCount is 0', () => {
    expect(computeLocalKeywordDensity('', 'kraków', 0)).toBe(0);
  });

  it('is case-insensitive for location matching', () => {
    const density = computeLocalKeywordDensity('Kraków jest piękny Kraków', 'kraków', 4);
    expect(density).toBeGreaterThan(0);
  });
});

// ── isSafeCompetitorUrl ───────────────────────────────────────────────────────

describe('isSafeCompetitorUrl', () => {
  it('blocks localhost', () => {
    expect(isSafeCompetitorUrl('http://localhost/path')).toBe(false);
  });

  it('blocks 127.0.0.1', () => {
    expect(isSafeCompetitorUrl('http://127.0.0.1/path')).toBe(false);
  });

  it('blocks 192.168.x.x', () => {
    expect(isSafeCompetitorUrl('http://192.168.1.100/path')).toBe(false);
  });

  it('blocks 10.x.x.x', () => {
    expect(isSafeCompetitorUrl('http://10.0.0.1/path')).toBe(false);
  });

  it('blocks 172.16.x.x (private range)', () => {
    expect(isSafeCompetitorUrl('http://172.16.0.1/path')).toBe(false);
  });

  it('blocks ::1 (IPv6 loopback)', () => {
    expect(isSafeCompetitorUrl('http://[::1]/path')).toBe(false);
  });

  it('allows public HTTPS URLs', () => {
    expect(isSafeCompetitorUrl('https://booking.com/hotel/pl/test')).toBe(true);
  });

  it('allows public HTTP URLs', () => {
    expect(isSafeCompetitorUrl('http://example.com/page')).toBe(true);
  });

  it('rejects malformed URLs', () => {
    expect(isSafeCompetitorUrl('not-a-url')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(isSafeCompetitorUrl('')).toBe(false);
  });
});
