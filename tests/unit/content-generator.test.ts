import { describe, it, expect, vi } from 'vitest';
import { ContentGeneratorOutputSchema } from '@/modules/content-generator/types';

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: {
      create: vi.fn(),
    },
  })),
}));

// ── Fixtures ──────────────────────────────────────────────────────────────────

const VALID_OUTPUT = {
  faqItems: Array.from({ length: 5 }, (_, i) => ({
    question: `What is item ${i + 1}?`,
    answer: `This is the answer to question ${i + 1}. It provides useful information.`,
  })),
  contentBrief: {
    proposedTitle: 'Complete Guide to Topic',
    sections: Array.from({ length: 4 }, (_, i) => ({
      heading: `Section Heading ${i + 1}`,
      purpose: `This section covers the key aspects of topic area ${i + 1}.`,
    })),
  },
};

// ── GEN-01: Schema validation ─────────────────────────────────────────────────

describe('ContentGeneratorOutputSchema', () => {
  it('GEN-01: validates correct output with 5 faqItems and 4 sections', () => {
    const result = ContentGeneratorOutputSchema.safeParse(VALID_OUTPUT);
    expect(result.success).toBe(true);
  });

  it('GEN-02: rejects faqItems.length = 4 (below minimum of 5)', () => {
    const result = ContentGeneratorOutputSchema.safeParse({
      ...VALID_OUTPUT,
      faqItems: VALID_OUTPUT.faqItems.slice(0, 4),
    });
    expect(result.success).toBe(false);
  });

  it('GEN-03: rejects contentBrief.sections.length = 3 (below minimum of 4)', () => {
    const result = ContentGeneratorOutputSchema.safeParse({
      ...VALID_OUTPUT,
      contentBrief: {
        ...VALID_OUTPUT.contentBrief,
        sections: VALID_OUTPUT.contentBrief.sections.slice(0, 3),
      },
    });
    expect(result.success).toBe(false);
  });

  it('accepts faqItems.length = 10 (max boundary)', () => {
    const result = ContentGeneratorOutputSchema.safeParse({
      ...VALID_OUTPUT,
      faqItems: Array.from({ length: 10 }, (_, i) => ({
        question: `What is item ${i + 1}?`,
        answer: `This is the answer to question ${i + 1}. It provides useful information.`,
      })),
    });
    expect(result.success).toBe(true);
  });

  it('rejects faqItems.length = 11 (above maximum of 10)', () => {
    const result = ContentGeneratorOutputSchema.safeParse({
      ...VALID_OUTPUT,
      faqItems: Array.from({ length: 11 }, (_, i) => ({
        question: `What is item ${i + 1}?`,
        answer: `This is the answer to question ${i + 1}. It provides useful information.`,
      })),
    });
    expect(result.success).toBe(false);
  });

  it('rejects faqItem with question shorter than 5 chars', () => {
    const result = ContentGeneratorOutputSchema.safeParse({
      ...VALID_OUTPUT,
      faqItems: [
        { question: 'Hi?', answer: 'Short answer but long enough here.' },
        ...VALID_OUTPUT.faqItems.slice(1),
      ],
    });
    expect(result.success).toBe(false);
  });

  it('rejects faqItem with answer shorter than 10 chars', () => {
    const result = ContentGeneratorOutputSchema.safeParse({
      ...VALID_OUTPUT,
      faqItems: [
        { question: 'What is this?', answer: 'Short.' },
        ...VALID_OUTPUT.faqItems.slice(1),
      ],
    });
    expect(result.success).toBe(false);
  });
});

// ── GEN-04 through GEN-07: buildContentPrompt ─────────────────────────────────

describe('buildContentPrompt', () => {
  it('GEN-04: return value contains <untrusted_content> opening tag', async () => {
    const { buildContentPrompt } = await import('@/modules/content-generator/index');
    const prompt = buildContentPrompt({
      analysisId: 'test-id',
      url: 'https://example.com',
      score: 72,
      categoryScores: { title: 15, metaDescription: 12, headings: 14, content: 16, technical: 15 },
      issues: [],
      inferredKeyword: 'test keyword',
      relatedKeywords: [],
      extractedElements: {
        title: 'Test Page Title',
        metaDescription: 'Test meta description',
        h1: 'Test H1',
        h2s: [],
        bodyText: 'Sample body text for testing purposes.',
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
    });
    expect(prompt).toContain('<untrusted_content>');
  });

  it('GEN-05: return value contains </untrusted_content> closing tag', async () => {
    const { buildContentPrompt } = await import('@/modules/content-generator/index');
    const prompt = buildContentPrompt({
      analysisId: 'test-id',
      url: 'https://example.com',
      score: 72,
      categoryScores: { title: 15, metaDescription: 12, headings: 14, content: 16, technical: 15 },
      issues: [],
      inferredKeyword: 'test keyword',
      relatedKeywords: [],
      extractedElements: {
        title: 'Test Page Title',
        metaDescription: 'Test meta description',
        h1: 'Test H1',
        h2s: [],
        bodyText: 'Sample body text for testing purposes.',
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
    });
    expect(prompt).toContain('</untrusted_content>');
  });

  it('GEN-06: with real_estate industry, includes at least one faqTemplate string from the playbook', async () => {
    const { buildContentPrompt } = await import('@/modules/content-generator/index');
    const prompt = buildContentPrompt({
      analysisId: 'test-id',
      url: 'https://example.com',
      score: 72,
      categoryScores: { title: 15, metaDescription: 12, headings: 14, content: 16, technical: 15 },
      issues: [],
      inferredKeyword: 'apartament Warszawa',
      relatedKeywords: [],
      extractedElements: {
        title: 'Apartament na sprzedaz',
        metaDescription: 'Opis',
        h1: 'Apartament',
        h2s: [],
        bodyText: 'Mieszkanie do sprzedazy.',
      },
      recommendations: {
        titleRewrite: { text: 'Rewritten title', reasoning: 'Because.' },
        metaDescriptionRewrite: { text: 'Rewritten meta description that is longer.', reasoning: 'Because.' },
        h1Rewrite: { text: 'Rewritten H1 heading', reasoning: 'Because.' },
        overallSummary: 'Overall summary here.',
        keywordProposals: [],
      },
      aiStatus: 'success',
      industryResult: {
        industry: 'real_estate',
        confidence: 0.95,
        detectedEntities: { city: 'Warszawa', district: 'Mokotow', propertyType: 'apartament' },
        subtype: 'apartment_listing',
      },
      createdAt: '2026-05-01T00:00:00Z',
    });
    // The real_estate playbook has faqTemplates containing "property_type" or substituted versions
    // The prompt should include at least one FAQ seed question (possibly with substituted values)
    const hasPlaybookContent =
      prompt.includes('Jak kupić') ||
      prompt.includes('Ile kosztuje') ||
      prompt.includes('cena za m²') ||
      prompt.includes('dzielnice') ||
      prompt.includes('zakupu nieruchomości');
    expect(hasPlaybookContent).toBe(true);
  });

  it('GEN-07: with competitor data, includes at least one h2 from competitors[0].h2s', async () => {
    const { buildContentPrompt } = await import('@/modules/content-generator/index');
    const prompt = buildContentPrompt({
      analysisId: 'test-id',
      url: 'https://example.com',
      score: 72,
      categoryScores: { title: 15, metaDescription: 12, headings: 14, content: 16, technical: 15 },
      issues: [],
      inferredKeyword: 'test keyword',
      relatedKeywords: [],
      extractedElements: {
        title: 'Test Page Title',
        metaDescription: 'Test meta description',
        h1: 'Test H1',
        h2s: [],
        bodyText: 'Sample body text for testing.',
      },
      recommendations: {
        titleRewrite: { text: 'Rewritten title', reasoning: 'Because.' },
        metaDescriptionRewrite: { text: 'Rewritten meta description that is longer.', reasoning: 'Because.' },
        h1Rewrite: { text: 'Rewritten H1 heading', reasoning: 'Because.' },
        overallSummary: 'Overall summary here.',
        keywordProposals: [],
      },
      aiStatus: 'success',
      competitorData: {
        query: 'test keyword',
        competitors: [
          {
            url: 'https://competitor.com',
            title: 'Competitor Title',
            metaDescription: 'Competitor meta',
            h1: 'Competitor H1',
            h2s: ['Unique Competitor H2 Heading One', 'Unique Competitor H2 Heading Two'],
          },
        ],
      },
      createdAt: '2026-05-01T00:00:00Z',
    });
    expect(prompt).toContain('Unique Competitor H2 Heading One');
  });

  it('with industry = unknown, does not throw and returns a string with generic FAQ seeds', async () => {
    const { buildContentPrompt } = await import('@/modules/content-generator/index');
    let prompt: string;
    expect(() => {
      prompt = buildContentPrompt({
        analysisId: 'test-id',
        url: 'https://example.com',
        score: 50,
        categoryScores: { title: 10, metaDescription: 10, headings: 10, content: 10, technical: 10 },
        issues: [],
        inferredKeyword: 'generic topic',
        relatedKeywords: [],
        extractedElements: {
          title: 'Generic Page',
          metaDescription: 'Generic meta',
          h1: 'Generic H1',
          h2s: [],
          bodyText: 'Generic body text here.',
        },
        recommendations: {
          titleRewrite: { text: 'Rewritten title', reasoning: 'Because.' },
          metaDescriptionRewrite: { text: 'Rewritten meta description that is longer.', reasoning: 'Because.' },
          h1Rewrite: { text: 'Rewritten H1 heading', reasoning: 'Because.' },
          overallSummary: 'Overall summary here.',
          keywordProposals: [],
        },
        aiStatus: 'success',
        industryResult: {
          industry: 'unknown',
          confidence: 0,
          detectedEntities: {},
        },
        createdAt: '2026-05-01T00:00:00Z',
      });
    }).not.toThrow();
    // Generic seeds should contain FAQ-like content about the topic
    expect(prompt!).toContain('generic topic');
  });
});
