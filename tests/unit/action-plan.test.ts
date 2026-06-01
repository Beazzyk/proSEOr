import { describe, it, expect, vi } from 'vitest';

vi.mock('@anthropic-ai/sdk', () => ({
  default: class MockAnthropic {
    messages = { create: vi.fn() };
  },
}));

import { ActionPlanSchema } from '@/modules/action-plan/types';
import { computeKeywordPriorities } from '@/modules/action-plan/priority';
import { KeywordProposalSchema } from '@/modules/ai/types';
import type { KeywordProposal } from '@/modules/ai/types';
import type { GscPageData } from '@/modules/google/types';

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
