import { describe, it, expect, vi } from 'vitest';

vi.mock('@anthropic-ai/sdk', () => ({
  default: class MockAnthropic {
    messages = { create: vi.fn() };
  },
}));

import { ComparisonInsightSchema } from '@/modules/comparison-insight/types';
import { computeCompetitorComparison } from '@/modules/comparison-insight/index';
import type { CompetitorData } from '@/modules/competitor/types';
import type { SanitizedPage } from '@/modules/scraper/types';
import type { MetricRow } from '@/modules/comparison-insight/types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeScrapedPage = (overrides: Partial<SanitizedPage> = {}): SanitizedPage => ({
  url: 'https://example.com',
  fetchedAt: new Date(),
  title: 'Test Page',
  metaDescription: 'Test meta description',
  h1: 'Test H1',
  h1Count: 1,
  h2s: ['H2 One'],
  h3s: ['FAQ'],
  bodyText: 'short body',
  wordCount: 300,
  statusCode: 200,
  isLikelyJsRendered: false,
  images: { total: 3, missingAlt: 2, emptyAlt: 0, withoutDimensions: 0, withGenericFilenames: 0 },
  canonical: '',
  hasViewport: true,
  langAttr: 'en',
  robotsNoindex: false,
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  ogUrl: '',
  ogType: '',
  structuredDataTypes: [],
  publishedTime: '',
  authorName: '',
  lcpImageHasLazy: false,
  lcpImageHasFetchPriority: false,
  hasPreloadImage: false,
  internalLinks: 0,
  externalLinks: 0,
  linksWithoutAnchorText: 0,
  isWordPress: false,
  wordPressSeoPlugin: 'none',
  ...overrides,
});

const makeCompetitorData = (competitors: Array<{
  wordCount?: number;
  hasFaq?: boolean;
  schemaMarkupPresent?: boolean;
  imageAltCount?: number;
  localKeywordDensity?: number;
}>): CompetitorData => ({
  query: 'test query',
  competitors: competitors.map((c, i) => ({
    url: `https://competitor-${i}.com`,
    title: `Competitor ${i}`,
    metaDescription: '',
    h1: '',
    h2s: [],
    relevanceScore: 80,
    ...c,
  })),
});

// ── ComparisonInsightSchema tests ─────────────────────────────────────────────

describe('ComparisonInsightSchema', () => {
  it('accepts a paragraph with exactly 50 characters (minimum)', () => {
    const result = ComparisonInsightSchema.safeParse({ paragraph: 'x'.repeat(50) });
    expect(result.success).toBe(true);
  });

  it('rejects a paragraph with 49 characters (below minimum)', () => {
    const result = ComparisonInsightSchema.safeParse({ paragraph: 'x'.repeat(49) });
    expect(result.success).toBe(false);
  });

  it('rejects a paragraph with 801 characters (above maximum)', () => {
    const result = ComparisonInsightSchema.safeParse({ paragraph: 'x'.repeat(801) });
    expect(result.success).toBe(false);
  });

  it('accepts a paragraph with exactly 800 characters (maximum)', () => {
    const result = ComparisonInsightSchema.safeParse({ paragraph: 'x'.repeat(800) });
    expect(result.success).toBe(true);
  });
});

// ── avgDefined behavior tests (tested via computeCompetitorComparison) ────────

describe('avgDefined helper (via computeCompetitorComparison)', () => {
  it('skips undefined wordCount values — does not treat undefined as 0', () => {
    // Competitor 1 has wordCount: undefined, competitor 2 has wordCount: 1000
    // Expected avg: 1000 (only defined value), not 500 (if undefined counted as 0)
    const competitorData = makeCompetitorData([
      { wordCount: undefined },
      { wordCount: 1000 },
    ]);
    const scraped = makeScrapedPage();

    const result = computeCompetitorComparison(scraped, competitorData);
    const wordCountRow = result.rows.find((r: MetricRow) => r.metric === 'Word Count');
    expect(wordCountRow).toBeDefined();
    // avgCompetitor should be 1000 (only 1 defined value), not ~500 (wrong: averaging undefined as 0)
    expect(wordCountRow?.avgCompetitor).toBe(1000);
  });

  it('returns null avgCompetitor when all competitor wordCount values are undefined', () => {
    const competitorData = makeCompetitorData([
      { wordCount: undefined },
      { wordCount: undefined },
    ]);
    const scraped = makeScrapedPage();

    const result = computeCompetitorComparison(scraped, competitorData);
    const wordCountRow = result.rows.find((r: MetricRow) => r.metric === 'Word Count');
    expect(wordCountRow?.avgCompetitor).toBeNull();
  });

  it('averages multiple defined wordCount values correctly', () => {
    const competitorData = makeCompetitorData([
      { wordCount: 1200 },
      { wordCount: 800 },
    ]);
    const scraped = makeScrapedPage();

    const result = computeCompetitorComparison(scraped, competitorData);
    const wordCountRow = result.rows.find((r: MetricRow) => r.metric === 'Word Count');
    expect(wordCountRow?.avgCompetitor).toBe(1000);
  });
});

// ── majorityDefined behavior tests (tested via computeCompetitorComparison) ───

describe('majorityDefined helper (via computeCompetitorComparison)', () => {
  it('returns true when majority of defined competitor FAQ values are true', () => {
    // 2 of 3 have hasFaq: undefined, 1 has hasFaq: true
    // majority of defined values (1/1 = 100%) → true
    const competitorData = makeCompetitorData([
      { hasFaq: undefined },
      { hasFaq: undefined },
      { hasFaq: true },
    ]);
    const scraped = makeScrapedPage();

    const result = computeCompetitorComparison(scraped, competitorData);
    const faqRow = result.rows.find((r: MetricRow) => r.metric === 'FAQ Section');
    expect(faqRow?.avgCompetitor).toBe(true);
  });

  it('returns null when all competitor hasFaq values are undefined', () => {
    const competitorData = makeCompetitorData([
      { hasFaq: undefined },
      { hasFaq: undefined },
    ]);
    const scraped = makeScrapedPage();

    const result = computeCompetitorComparison(scraped, competitorData);
    const faqRow = result.rows.find((r: MetricRow) => r.metric === 'FAQ Section');
    expect(faqRow?.avgCompetitor).toBeNull();
  });

  it('returns false when majority of defined competitor values are false', () => {
    const competitorData = makeCompetitorData([
      { hasFaq: false },
      { hasFaq: false },
      { hasFaq: true },
    ]);
    const scraped = makeScrapedPage();

    const result = computeCompetitorComparison(scraped, competitorData);
    const faqRow = result.rows.find((r: MetricRow) => r.metric === 'FAQ Section');
    expect(faqRow?.avgCompetitor).toBe(false);
  });
});

// ── computeCompetitorComparison integration tests ─────────────────────────────

describe('computeCompetitorComparison', () => {
  it('returns 5 metric rows with correct userValue and avgCompetitor', () => {
    const competitorData = makeCompetitorData([
      { wordCount: 1200, hasFaq: true, schemaMarkupPresent: true, imageAltCount: 8, localKeywordDensity: 2.0 },
      { wordCount: 800, hasFaq: false, schemaMarkupPresent: true, imageAltCount: 12, localKeywordDensity: 1.0 },
    ]);
    const scraped = makeScrapedPage({
      wordCount: 300,
      h2s: ['H2 One'],
      h3s: ['FAQ'],
      bodyText: 'short body',
      structuredDataTypes: [],
      images: { total: 3, missingAlt: 2, emptyAlt: 0, withoutDimensions: 0, withGenericFilenames: 0 },
    });

    const result = computeCompetitorComparison(scraped, competitorData);

    expect(result.rows).toHaveLength(5);
    const wordCountRow = result.rows.find((r: MetricRow) => r.metric === 'Word Count');
    expect(wordCountRow?.userValue).toBe(300);
    expect(wordCountRow?.avgCompetitor).toBe(1000);
  });

  it('records correct competitorCount equal to number of competitors in input', () => {
    const competitorData = makeCompetitorData([
      { wordCount: 1000 },
      { wordCount: 1200 },
      { wordCount: 900 },
    ]);
    const scraped = makeScrapedPage();

    const result = computeCompetitorComparison(scraped, competitorData);

    expect(result.competitorCount).toBe(3);
  });
});
