import type { AnalysisResult } from '../analyzer/types';
import type { AiRecommendations } from '../ai/types';

export type { AnalysisResult } from '../analyzer/types';
export type { AiRecommendations } from '../ai/types';

export interface FullAnalysisResult {
  analysisId: string;
  url: string;
  score: number;
  categoryScores: AnalysisResult['categoryScores'];
  issues: AnalysisResult['issues'];
  inferredKeyword: string;
  extractedElements: AnalysisResult['extractedElements'];
  recommendations: AiRecommendations;
  aiStatus: 'success' | 'failed';
  createdAt: string;
}
