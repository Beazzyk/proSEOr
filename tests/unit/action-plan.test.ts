import { describe, it, expect, vi } from 'vitest';

vi.mock('@anthropic-ai/sdk', () => ({
  default: class MockAnthropic {
    messages = { create: vi.fn() };
  },
}));

import { ActionPlanSchema } from '@/modules/action-plan/types';
import { buildActionPlanPrompt } from '@/modules/action-plan/index';
import { computeKeywordPriorities } from '@/modules/action-plan/priority';
import { KeywordProposalSchema } from '@/modules/ai/types';
import type { KeywordProposal } from '@/modules/ai/types';
import type { GscPageData } from '@/modules/google/types';
import type { FullAnalysisResult } from '@/modules/analysis/types';
import type { IndustryResult } from '@/modules/vertical/types';

/** Minimal valid FullAnalysisResult for action plan prompt builder tests */
function makeFullAnalysisResult(overrides: Partial<FullAnalysisResult> = {}): FullAnalysisResult {
  return {
    analysisId: 'test-id',
    url: 'https://example.com',
    score: 72,
    categoryScores: { title: 15, metaDescription: 12, headings: 14, content: 16, technical: 15, images: 10 },
    issues: [],
    inferredKeyword: 'test keyword',
    relatedKeywords: [],
    extractedElements: {
      title: 'Test Page Title',
      metaDescription: 'Test meta description',
      h1: 'Test H1',
      h1Count: 1,
      h2s: [],
      h3s: [],
      wordCount: 100,
      bodyText: 'Sample body text for testing purposes.',
      images: { total: 0, missingAlt: 0, emptyAlt: 0, withoutDimensions: 0, withGenericFilenames: 0 },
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
    },
    recommendations: {
      titleRewrite: { text: 'Rewritten title', reasoning: 'Because.' },
      metaDescriptionRewrite: { text: 'Rewritten meta description that is longer.', reasoning: 'Because.' },
      h1Rewrite: { text: 'Rewritten H1 heading', reasoning: 'Because.' },
      overallSummary: 'Overall summary here.',
      keywordProposals: [],
    },
    aiStatus: 'success',
    createdAt: '2026-05-01T00:00:00Z',
    ...overrides,
  };
}

// Test data fixtures
const makeProposal = (overrides: Partial<KeywordProposal>): KeywordProposal => ({
  keyword: 'test keyword',
  rationale: 'test',
  intent: 'informational',
  difficulty: 'medium',
  source: 'inferred',
  confidence: 50,
  ...overrides,
});

describe('ActionPlanSchema', () => {
  it('accepts exactly 3 actions', () => {
    const input = {
      actions: [
        { title: 'Fix your H1', impact: 'High', rationale: 'H1 is missing the primary keyword.' },
        { title: 'Add FAQ section', impact: 'Medium', rationale: 'Competitors have FAQ sections.' },
        { title: 'Expand content', impact: 'Medium', rationale: 'Only 300 words; add 200 more.' },
      ],
    };
    const result = ActionPlanSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('rejects fewer than 3 actions', () => {
    const input = {
      actions: [
        { title: 'Fix your H1', impact: 'High', rationale: 'H1 is missing the primary keyword.' },
      ],
    };
    const result = ActionPlanSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it('rejects more than 3 actions', () => {
    const input = {
      actions: [
        { title: 'Fix your H1', impact: 'High', rationale: 'H1 is missing the primary keyword.' },
        { title: 'Add FAQ section', impact: 'Medium', rationale: 'Competitors have FAQ sections.' },
        { title: 'Expand content', impact: 'Medium', rationale: 'Only 300 words; add 200 more.' },
        { title: 'Extra action', impact: 'Low', rationale: 'Should not be here at all.' },
      ],
    };
    const result = ActionPlanSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});

describe('computeKeywordPriorities', () => {
  it('assigns 3 distinct priorities for 3 proposals without GSC (difficulty-only)', () => {
    const proposals = [
      makeProposal({ keyword: 'easy', difficulty: 'low' }),
      makeProposal({ keyword: 'medium', difficulty: 'medium' }),
      makeProposal({ keyword: 'hard', difficulty: 'high' }),
    ];
    const result = computeKeywordPriorities(proposals, null);
    const priorities = result.map((r) => r.priority);
    expect(priorities).toContain('High');
    expect(priorities).toContain('Medium');
    expect(priorities).toContain('Low');
  });

  it('assigns High priority to lowest-difficulty proposal without GSC', () => {
    const proposals = [
      makeProposal({ keyword: 'easy', difficulty: 'low' }),
      makeProposal({ keyword: 'hard1', difficulty: 'high' }),
      makeProposal({ keyword: 'hard2', difficulty: 'high' }),
    ];
    const result = computeKeywordPriorities(proposals, null);
    const easyProposal = result.find((r) => r.keyword === 'easy');
    expect(easyProposal?.priority).toBe('High');
  });

  it('uses GSC impressions × position factor × difficulty factor when GSC data matches', () => {
    const gscData: GscPageData = {
      siteUrl: 'https://example.com',
      topQueries: [
        { query: 'high impressions', impressions: 1000, position: 5, clicks: 50, ctr: 5 },
        { query: 'low impressions', impressions: 10, position: 50, clicks: 1, ctr: 1 },
      ],
      siteWideTopQueries: [],
      totalClicks: 51,
      totalImpressions: 1010,
      avgCtr: 5,
      avgPosition: 27.5,
      dateRange: '28d',
    };
    const proposals = [
      makeProposal({ keyword: 'low impressions', difficulty: 'low' }),
      makeProposal({ keyword: 'high impressions', difficulty: 'high' }),
    ];
    const result = computeKeywordPriorities(proposals, gscData);
    // high impressions × good position should outrank low impressions × bad position despite difficulty
    const highImpressionsProposal = result.find((r) => r.keyword === 'high impressions');
    const lowImpressionsProposal = result.find((r) => r.keyword === 'low impressions');
    // high impressions (1000 × 0.95 × 0.25 = 237.5) > low impressions (10 × 0.5 × 0.75 = 3.75)
    expect(highImpressionsProposal?.priority).toBe('High');
    expect(lowImpressionsProposal?.priority).toBe('Low');
  });
});

describe('KeywordProposalSchema backward compatibility', () => {
  it('accepts proposal with priority field', () => {
    const proposal = {
      keyword: 'test keyword', rationale: 'test', intent: 'informational',
      difficulty: 'low', priority: 'High',
    };
    expect(KeywordProposalSchema.safeParse(proposal).success).toBe(true);
  });

  it('accepts proposal without priority field (old analyses)', () => {
    const proposal = {
      keyword: 'test keyword', rationale: 'test', intent: 'informational',
      difficulty: 'low',
    };
    expect(KeywordProposalSchema.safeParse(proposal).success).toBe(true);
  });
});

// ── Phase 13: Benchmark injection ────────────────────────────────────────────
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
    expect(prompt).toContain('FAQ section: 6 questions');
    expect(prompt).toContain('Typical H2 count: 5 sections');
    expect(prompt).toContain('Local SEO focus: district + city');
  });

  it('includes saas benchmark without local SEO focus line', () => {
    const result = makeFullAnalysisResult({
      industryResult: {
        industry: 'saas',
        confidence: 0.90,
        detectedEntities: {},
        location: undefined,
      } as IndustryResult,
    });
    const prompt = buildActionPlanPrompt(result);
    expect(prompt).toContain('Industry benchmarks');
    expect(prompt).toContain('Typical word count: 2000 words');
    expect(prompt).not.toContain('Local SEO focus');
  });

  it('does not include benchmark lines when industry has no playbook', () => {
    const result = makeFullAnalysisResult({
      industryResult: {
        industry: 'unknown',
        confidence: 0.70,
        detectedEntities: {},
        location: undefined,
      } as IndustryResult,
    });
    const prompt = buildActionPlanPrompt(result);
    expect(prompt).not.toContain('Industry benchmarks');
  });
});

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
