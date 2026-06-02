import { z } from 'zod';

export const ComparisonInsightSchema = z.object({
  paragraph: z.string().min(50).max(800),
});

export type ComparisonInsight = z.infer<typeof ComparisonInsightSchema>;

// MetricRow and CompetitorComparison are system-computed (not AI output) — plain interfaces, no Zod
export interface MetricRow {
  metric: string;
  userValue: string | number | boolean | null;
  avgCompetitor: string | number | boolean | null;
  unit?: string;
  userWins: boolean | null; // null = cannot compare (both null)
}

export interface CompetitorComparison {
  rows: MetricRow[];
  competitorCount: number;
}
