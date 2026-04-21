import { describe, it, expect, vi } from 'vitest';
import { AiOutputError, AiRecommendationsSchema } from '@/modules/ai/types';

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: {
      create: vi.fn(),
    },
  })),
}));

const VALID_AI_OUTPUT = {
  titleRewrite: { text: 'Best SEO Tools 2024', reasoning: 'Includes year for freshness.' },
  metaDescriptionRewrite: {
    text: 'Discover the top SEO tools to boost your rankings in 2024. Free trial available.',
    reasoning: 'CTR-focused with a clear benefit and CTA.',
  },
  h1Rewrite: { text: 'Top SEO Tools for Digital Marketers', reasoning: 'Keyword-aligned.' },
  overallSummary: 'The page has good structure but needs stronger keyword placement.',
};

describe('AiRecommendationsSchema', () => {
  it('validates correct output', () => {
    const result = AiRecommendationsSchema.safeParse(VALID_AI_OUTPUT);
    expect(result.success).toBe(true);
  });

  it('rejects title longer than 60 chars', () => {
    const result = AiRecommendationsSchema.safeParse({
      ...VALID_AI_OUTPUT,
      titleRewrite: {
        text: 'A'.repeat(61),
        reasoning: 'test',
      },
    });
    expect(result.success).toBe(false);
  });

  it('rejects meta description longer than 160 chars', () => {
    const result = AiRecommendationsSchema.safeParse({
      ...VALID_AI_OUTPUT,
      metaDescriptionRewrite: {
        text: 'A'.repeat(161),
        reasoning: 'test',
      },
    });
    expect(result.success).toBe(false);
  });

  it('rejects missing reasoning field', () => {
    const result = AiRecommendationsSchema.safeParse({
      ...VALID_AI_OUTPUT,
      titleRewrite: { text: 'Short title' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects empty reasoning string', () => {
    const result = AiRecommendationsSchema.safeParse({
      ...VALID_AI_OUTPUT,
      titleRewrite: { text: 'Short title', reasoning: '' },
    });
    expect(result.success).toBe(false);
  });
});

describe('AiOutputError', () => {
  it('has correct name and code', () => {
    const err = new AiOutputError('test error', 'TIMEOUT');
    expect(err.name).toBe('AiOutputError');
    expect(err.code).toBe('TIMEOUT');
    expect(err.message).toBe('test error');
  });

  it('defaults code to AI_OUTPUT_ERROR', () => {
    const err = new AiOutputError('test');
    expect(err.code).toBe('AI_OUTPUT_ERROR');
  });
});
