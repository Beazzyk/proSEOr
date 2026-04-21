import { z } from 'zod';

export const AiRecommendationsSchema = z.object({
  titleRewrite: z.object({
    text: z.string().max(60),
    reasoning: z.string().min(1),
  }),
  metaDescriptionRewrite: z.object({
    text: z.string().max(160),
    reasoning: z.string().min(1),
  }),
  h1Rewrite: z.object({
    text: z.string().min(1),
    reasoning: z.string().min(1),
  }),
  overallSummary: z.string().min(1),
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
