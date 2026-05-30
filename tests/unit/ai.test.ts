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

  it('rejects title longer than 120 chars', () => {
    const result = AiRecommendationsSchema.safeParse({
      ...VALID_AI_OUTPUT,
      titleRewrite: { text: 'A'.repeat(121), reasoning: 'test' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects meta description longer than 320 chars', () => {
    const result = AiRecommendationsSchema.safeParse({
      ...VALID_AI_OUTPUT,
      metaDescriptionRewrite: { text: 'A'.repeat(321), reasoning: 'test' },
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

  it('allows empty reasoning string (coercion fallback path)', () => {
    // When Claude returns a plain string, preprocess sets reasoning: '' — must pass validation
    const result = AiRecommendationsSchema.safeParse({
      ...VALID_AI_OUTPUT,
      titleRewrite: { text: 'Short title', reasoning: '' },
    });
    expect(result.success).toBe(true);
  });

  it('coerces plain string to {text, reasoning} object', () => {
    const result = AiRecommendationsSchema.safeParse({
      ...VALID_AI_OUTPUT,
      titleRewrite: 'A plain string rewrite',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.titleRewrite.text).toBe('A plain string rewrite');
      expect(result.data.titleRewrite.reasoning).toBe('');
    }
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
