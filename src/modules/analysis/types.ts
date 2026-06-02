import type { AnalysisResult } from '../analyzer/types';
import type { AiRecommendations } from '../ai/types';
import type { GoogleAnalyticsData } from '../google/types';
import type { IndustryResult } from '../vertical/types';
import type { CompetitorData } from '../competitor/types';
import type { ContentGeneratorOutput } from '../content-generator/types';
import type { ActionPlan } from '../action-plan/types';
import type { ComparisonInsight, CompetitorComparison } from '../comparison-insight/types';
import type { ContentGapAnalysis } from '../content-gap/types';

export type { AnalysisResult } from '../analyzer/types';
export type { AiRecommendations } from '../ai/types';

export interface FullAnalysisResult {
  analysisId: string;
  url: string;
  score: number;
  categoryScores: AnalysisResult['categoryScores'];
  issues: AnalysisResult['issues'];
  inferredKeyword: string;
  relatedKeywords: string[];
  extractedElements: AnalysisResult['extractedElements'];
  recommendations: AiRecommendations;
  aiStatus: 'success' | 'failed';
  aiError?: string;
  googleData?: GoogleAnalyticsData;
  isJsRendered?: boolean;
  industryResult?: IndustryResult;
  competitorData?: CompetitorData;
  generatedContent?: ContentGeneratorOutput;
  actionPlan?: ActionPlan;
  comparisonInsight?: ComparisonInsight;
  competitorComparison?: CompetitorComparison;
  contentGapAnalysis?: ContentGapAnalysis;
  createdAt: string;
}
