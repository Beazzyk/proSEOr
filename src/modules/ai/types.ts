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

export const KeywordProposalSchema = z.object({
  keyword: z.string().min(1).max(100),
  rationale: z.string().min(1),
  intent: z.enum(['informational', 'transactional', 'navigational']),
  difficulty: z.enum(['low', 'medium', 'high']),
  /** Data source backing this keyword. Scale for confidence: gsc_direct 85–95, gsc_semantic 70–84, industry_pattern 55–75, inferred 40–65 */
  source: z.enum(['gsc_direct', 'gsc_semantic', 'industry_pattern', 'inferred']).default('inferred'),
  /** Confidence score 0–100 (NOT 0–1). */
  confidence: z.number().min(0).max(100).default(50),
  /** Computed priority: High/Medium/Low from GSC impressions × position × difficulty formula */
  priority: z.enum(['High', 'Medium', 'Low']).optional(),
});

export type KeywordProposal = z.infer<typeof KeywordProposalSchema>;
export type KeywordSource = 'gsc_direct' | 'gsc_semantic' | 'industry_pattern' | 'inferred';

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
