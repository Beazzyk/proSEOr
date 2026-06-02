import { z } from 'zod';

export const ContentGapTopicSchema = z.object({
  topic: z.string().min(1).max(100),
  competitorCount: z.number().int().min(1).max(3),
  impact: z.enum(['High', 'Medium', 'Low']),
  rationale: z.string().min(1).max(300),
});

export const ContentGapAnalysisSchema = z.object({
  topics: z.array(ContentGapTopicSchema).max(8),
});

export type ContentGapTopic = z.infer<typeof ContentGapTopicSchema>;
export type ContentGapAnalysis = z.infer<typeof ContentGapAnalysisSchema>;
