import { z } from 'zod';

// Coerce string → {text, reasoning} so Claude's occasional format slip doesn't crash analysis
const makeRewriteField = (maxText: number) =>
  z.preprocess(
    (val) => {
      if (typeof val === 'string') return { text: val, reasoning: '' };
      if (val == null) return val;
      return val;
    },
    z.object({ text: z.string().min(1).max(maxText), reasoning: z.string() }),
  );

const KeywordProposalSchema = z.object({
  keyword: z.string().min(1).max(100),
  rationale: z.string().min(1),
  intent: z.enum(['informational', 'transactional', 'navigational']),
  difficulty: z.enum(['low', 'medium', 'high']),
});

export type KeywordProposal = z.infer<typeof KeywordProposalSchema>;

export const AiRecommendationsSchema = z.object({
  titleRewrite: makeRewriteField(120),
  metaDescriptionRewrite: makeRewriteField(320),
  h1Rewrite: makeRewriteField(200),
  overallSummary: z.string().min(1),
  keywordProposals: z.array(KeywordProposalSchema).min(1).max(7).default([]),
});

export type AiRecommendations = z.infer<typeof AiRecommendationsSchema>;

export class AiOutputError extends Error {
  code: string;
  constructor(message: string, code = 'AI_OUTPUT_ERROR') {
    super(message);
    this.name = 'AiOutputError';
    this.code = code;
  }
}
