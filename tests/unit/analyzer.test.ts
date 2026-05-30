import { describe, it, expect } from 'vitest';
import { analyzePage } from '@/modules/analyzer/index';
import type { SanitizedPage } from '@/modules/scraper/types';

function makePage(overrides: Partial<SanitizedPage> = {}): SanitizedPage {
  return {
    url: 'https://example.com',
    fetchedAt: new Date(),
    statusCode: 200,
    title: 'Best SEO Tools for Marketers',
    metaDescription: 'Discover the best SEO tools to improve your search rankings and drive organic traffic to your website.',
    h1: 'Top SEO Tools for Digital Marketers',
    h2s: ['Keyword Research Tools', 'On-Page SEO Tools', 'Link Building Tools'],
    h3s: [],
    bodyText: 'seo '.repeat(80) + 'tools '.repeat(80) + 'marketing '.repeat(80) + 'content '.repeat(80),
    wordCount: 320,
    isLikelyJsRendered: false,
    h1Count: 1,
    images: { total: 0, missingAlt: 0, emptyAlt: 0, withoutDimensions: 0, withGenericFilenames: 0 },
    canonical: 'https://example.com',
    hasViewport: true,
    langAttr: 'en',
    robotsNoindex: false,
    ogTitle: 'Best SEO Tools for Marketers',
    ogDescription: 'Discover the best SEO tools.',
    ogImage: 'https://example.com/og.jpg',
    ogUrl: 'https://example.com',
    ogType: '',
    structuredDataTypes: ['Article'],
    publishedTime: '2024-01-15T08:00:00Z',
    authorName: 'Test Author',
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

describe('analyzePage', () => {
  it('returns a score between 0 and 100', () => {
    const result = analyzePage(makePage());
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('returns all 5 category scores', () => {
    const result = analyzePage(makePage());
    expect(result.categoryScores).toHaveProperty('title');
    expect(result.categoryScores).toHaveProperty('metaDescription');
    expect(result.categoryScores).toHaveProperty('headings');
    expect(result.categoryScores).toHaveProperty('content');
    expect(result.categoryScores).toHaveProperty('technical');
  });

  it('scores 0 for title category when title is missing', () => {
    const result = analyzePage(makePage({ title: '' }));
    expect(result.categoryScores.title).toBe(0);
  });

  it('flags Critical issue for missing title', () => {
    const result = analyzePage(makePage({ title: '' }));
    const critical = result.issues.filter((i) => i.severity === 'Critical' && i.field === 'title');
    expect(critical.length).toBeGreaterThan(0);
  });

  it('flags Critical issue for missing H1', () => {
    const result = analyzePage(makePage({ h1: '' }));
    const critical = result.issues.filter((i) => i.severity === 'Critical' && i.field === 'h1');
    expect(critical.length).toBeGreaterThan(0);
  });

  it('flags Critical issue for missing meta description', () => {
    const result = analyzePage(makePage({ metaDescription: '' }));
    const critical = result.issues.filter(
      (i) => i.severity === 'Critical' && i.field === 'metaDescription',
    );
    expect(critical.length).toBeGreaterThan(0);
  });

  it('flags Critical issue for thin content (wordCount < 300)', () => {
    const result = analyzePage(makePage({ wordCount: 150, bodyText: 'word '.repeat(150) }));
    const critical = result.issues.filter(
      (i) => i.severity === 'Critical' && i.field === 'content',
    );
    expect(critical.length).toBeGreaterThan(0);
  });

  it('does not flag thin content for wordCount >= 300', () => {
    const result = analyzePage(makePage({ wordCount: 300 }));
    const thin = result.issues.filter(
      (i) => i.severity === 'Critical' && i.field === 'content',
    );
    expect(thin.length).toBe(0);
  });

  it('infers a keyword from title and headings', () => {
    const result = analyzePage(makePage());
    expect(result.inferredKeyword.length).toBeGreaterThan(0);
  });

  it('returns empty inferredKeyword when all text is stopwords', () => {
    const result = analyzePage(
      makePage({ title: 'the and or but', h1: 'a an the', h2s: ['in on at'], bodyText: '' }),
    );
    expect(result.inferredKeyword).toBe('');
  });

  it('title category gets max 20 points on perfect title', () => {
    const result = analyzePage(
      makePage({ title: 'seo marketing tools' }),
    );
    expect(result.categoryScores.title).toBeLessThanOrEqual(20);
  });

  it('extractedElements matches page fields', () => {
    const page = makePage();
    const result = analyzePage(page);
    expect(result.extractedElements.title).toBe(page.title);
    expect(result.extractedElements.h1).toBe(page.h1);
    expect(result.extractedElements.wordCount).toBe(page.wordCount);
  });
});
