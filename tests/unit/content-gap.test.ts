import { describe, it, expect, vi } from 'vitest';

// vi.hoisted ensures mockCreate is available when vi.mock factory runs (Vitest hoists vi.mock to top of file)
const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));

vi.mock('@anthropic-ai/sdk', () => ({
  default: class MockAnthropic {
    messages = { create: mockCreate };
  },
}));

import { ContentGapTopicSchema, ContentGapAnalysisSchema } from '@/modules/content-gap/types';
import { buildGapPrompt, callClaudeForGapAnalysis } from '@/modules/content-gap/index';
import type { CompetitorData } from '@/modules/competitor/types';
import type { SanitizedPage } from '@/modules/scraper/types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeScrapedPage = (overrides: Partial<SanitizedPage> = {}): SanitizedPage => ({
  url: 'https://example.com',
  fetchedAt: new Date(),
  title: 'Test Page',
  metaDescription: 'Test meta description',
  h1: 'Test H1',
  h1Count: 1,
  h2s: ['H2 One'],
  h3s: [],
  bodyText: 'This is the user page body text with some content about the topic.',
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
  bodySnippet?: string;
  wordCount?: number;
}>): CompetitorData => ({
  query: 'test query',
  competitors: competitors.map((c, i) => ({
    url: `https://competitor-${i + 1}.com`,
    title: `Competitor ${i + 1}`,
    metaDescription: '',
    h1: '',
    h2s: [],
    relevanceScore: 80,
    ...c,
  })),
});

const makeValidTopic = () => ({
  topic: 'Check-in times',
  competitorCount: 2,
  impact: 'High' as const,
  rationale: 'Guests need this information before booking.',
});

// ── ContentGapTopicSchema tests ───────────────────────────────────────────────

describe('ContentGapTopicSchema', () => {
  it('accepts a valid topic with all required fields', () => {
    const result = ContentGapTopicSchema.safeParse(makeValidTopic());
    expect(result.success).toBe(true);
  });

  it('requires topic string of min 1 char', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), topic: '' });
    expect(result.success).toBe(false);
  });

  it('rejects topic string longer than 100 chars', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), topic: 'x'.repeat(101) });
    expect(result.success).toBe(false);
  });

  it('requires competitorCount of at least 1 (rejects 0)', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), competitorCount: 0 });
    expect(result.success).toBe(false);
  });

  it('rejects competitorCount of 4 (above max of 3)', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), competitorCount: 4 });
    expect(result.success).toBe(false);
  });

  it('accepts competitorCount of 1 (minimum boundary)', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), competitorCount: 1 });
    expect(result.success).toBe(true);
  });

  it('accepts competitorCount of 3 (maximum boundary)', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), competitorCount: 3 });
    expect(result.success).toBe(true);
  });

  it('requires impact to be exactly High, Medium, or Low', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), impact: 'Critical' });
    expect(result.success).toBe(false);
  });

  it('accepts impact value High', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), impact: 'High' });
    expect(result.success).toBe(true);
  });

  it('accepts impact value Medium', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), impact: 'Medium' });
    expect(result.success).toBe(true);
  });

  it('accepts impact value Low', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), impact: 'Low' });
    expect(result.success).toBe(true);
  });

  it('requires rationale string of min 1 char', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), rationale: '' });
    expect(result.success).toBe(false);
  });

  it('rejects rationale string longer than 300 chars', () => {
    const result = ContentGapTopicSchema.safeParse({ ...makeValidTopic(), rationale: 'x'.repeat(301) });
    expect(result.success).toBe(false);
  });
});

// ── ContentGapAnalysisSchema tests ────────────────────────────────────────────

describe('ContentGapAnalysisSchema', () => {
  it('accepts topics array with 0 items (empty array is valid)', () => {
    const result = ContentGapAnalysisSchema.safeParse({ topics: [] });
    expect(result.success).toBe(true);
  });

  it('accepts topics array with exactly 8 items (at max boundary)', () => {
    const topics = Array.from({ length: 8 }, (_, i) => ({
      ...makeValidTopic(),
      topic: `Topic ${i + 1}`,
    }));
    const result = ContentGapAnalysisSchema.safeParse({ topics });
    expect(result.success).toBe(true);
  });

  it('rejects topics array with 9 items (above max)', () => {
    const topics = Array.from({ length: 9 }, (_, i) => ({
      ...makeValidTopic(),
      topic: `Topic ${i + 1}`,
    }));
    const result = ContentGapAnalysisSchema.safeParse({ topics });
    expect(result.success).toBe(false);
  });
});

// ── buildGapPrompt tests ──────────────────────────────────────────────────────

describe('buildGapPrompt', () => {
  it('wraps user body text in untrusted_content source="user-page" tags', () => {
    const scraped = makeScrapedPage({ bodyText: 'unique user body text content' });
    const competitorData = makeCompetitorData([]);

    const prompt = buildGapPrompt(scraped, competitorData);

    expect(prompt).toContain('<untrusted_content source="user-page">');
    expect(prompt).toContain('unique user body text content');
    expect(prompt).toContain('</untrusted_content>');
  });

  it('contains competitor untrusted_content block when first competitor has bodySnippet', () => {
    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([
      { bodySnippet: 'competitor one body text' },
    ]);

    const prompt = buildGapPrompt(scraped, competitorData);

    expect(prompt).toContain('<untrusted_content source="competitor-1">');
    expect(prompt).toContain('competitor one body text');
  });

  it('skips competitors with no bodySnippet (no untrusted_content block emitted for that competitor)', () => {
    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([
      { bodySnippet: undefined },
      { bodySnippet: 'second competitor has snippet' },
    ]);

    const prompt = buildGapPrompt(scraped, competitorData);

    // Should have competitor-1 (first with snippet) but not a separate block for the skipped one
    expect(prompt).toContain('<untrusted_content source="competitor-1">');
    expect(prompt).toContain('second competitor has snippet');
    // Should NOT have competitor-2 since only one has a snippet (first snippet → competitor-1)
    expect(prompt).not.toContain('<untrusted_content source="competitor-2">');
  });

  it('does not contain raw scraped body text outside of XML tags', () => {
    const scraped = makeScrapedPage({ bodyText: 'UNIQUESENTINEL_body_marker_xyz' });
    const competitorData = makeCompetitorData([]);

    const prompt = buildGapPrompt(scraped, competitorData);

    // The body text should only appear inside the untrusted_content block
    const bodyTagStart = prompt.indexOf('<untrusted_content source="user-page">');
    const bodyTagEnd = prompt.indexOf('</untrusted_content>');
    const sentinelIndex = prompt.indexOf('UNIQUESENTINEL_body_marker_xyz');

    expect(sentinelIndex).toBeGreaterThan(bodyTagStart);
    expect(sentinelIndex).toBeLessThan(bodyTagEnd);
  });

  it('includes Industry line when industryResult is provided and industry is not unknown', () => {
    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([]);

    const prompt = buildGapPrompt(scraped, competitorData, { industry: 'hospitality', location: undefined, confidence: 0.9, detectedEntities: {} });

    expect(prompt).toContain('Industry: hospitality');
  });

  it('omits Industry line when industryResult has industry unknown', () => {
    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([]);

    const prompt = buildGapPrompt(scraped, competitorData, { industry: 'unknown', location: undefined, confidence: 0.5, detectedEntities: {} });

    expect(prompt).not.toContain('Industry:');
  });
});

// ── callClaudeForGapAnalysis error handling tests ─────────────────────────────

describe('callClaudeForGapAnalysis', () => {
  it('throws AiOutputError with code TIMEOUT when client throws TimeoutError', async () => {
    const timeoutError = new Error('The operation timed out');
    timeoutError.name = 'TimeoutError';
    mockCreate.mockRejectedValueOnce(timeoutError);

    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([{ bodySnippet: 'some snippet' }]);

    await expect(callClaudeForGapAnalysis(scraped, competitorData)).rejects.toMatchObject({
      name: 'AiOutputError',
      code: 'TIMEOUT',
    });
  });

  it('throws AiOutputError with code NO_TOOL_USE when response has no tool_use block', async () => {
    mockCreate.mockResolvedValueOnce({
      content: [{ type: 'text', text: 'some text instead of tool use' }],
      stop_reason: 'end_turn',
    });

    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([{ bodySnippet: 'some snippet' }]);

    await expect(callClaudeForGapAnalysis(scraped, competitorData)).rejects.toMatchObject({
      name: 'AiOutputError',
      code: 'NO_TOOL_USE',
    });
  });

  it('throws AiOutputError with code VALIDATION_ERROR when tool_use.input has 9 topics (fails Zod max 8)', async () => {
    const nineTopics = Array.from({ length: 9 }, (_, i) => ({
      ...makeValidTopic(),
      topic: `Topic ${i + 1}`,
    }));
    mockCreate.mockResolvedValueOnce({
      content: [{ type: 'tool_use', name: 'report_content_gaps', input: { topics: nineTopics } }],
      stop_reason: 'tool_use',
    });

    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([{ bodySnippet: 'some snippet' }]);

    await expect(callClaudeForGapAnalysis(scraped, competitorData)).rejects.toMatchObject({
      name: 'AiOutputError',
      code: 'VALIDATION_ERROR',
    });
  });

  it('returns parsed ContentGapAnalysis when Claude returns valid tool_use with 0 topics', async () => {
    mockCreate.mockResolvedValueOnce({
      content: [{ type: 'tool_use', name: 'report_content_gaps', input: { topics: [] } }],
      stop_reason: 'tool_use',
    });

    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([{ bodySnippet: 'some snippet' }]);

    const result = await callClaudeForGapAnalysis(scraped, competitorData);

    expect(result).toEqual({ topics: [] });
  });

  it('returns parsed ContentGapAnalysis when Claude returns valid tool_use with multiple topics', async () => {
    const validTopics = [makeValidTopic(), { ...makeValidTopic(), topic: 'Parking info', impact: 'Medium' as const }];
    mockCreate.mockResolvedValueOnce({
      content: [{ type: 'tool_use', name: 'report_content_gaps', input: { topics: validTopics } }],
      stop_reason: 'tool_use',
    });

    const scraped = makeScrapedPage();
    const competitorData = makeCompetitorData([{ bodySnippet: 'some snippet' }]);

    const result = await callClaudeForGapAnalysis(scraped, competitorData);

    expect(result.topics).toHaveLength(2);
    expect(result.topics[0]?.topic).toBe('Check-in times');
  });
});
