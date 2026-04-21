import { fetchAndParse, isScraperError } from '../scraper/index';
import { analyzePage } from '../analyzer/index';
import { callClaude } from '../ai/index';
import { createClient } from '@/lib/supabase/server';
import type { FullAnalysisResult } from './types';
import type { AiRecommendations } from '../ai/types';

export type { FullAnalysisResult } from './types';

export class ScraperError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.name = 'ScraperError';
    this.code = code;
  }
}

const FAILED_RECOMMENDATIONS: AiRecommendations = {
  titleRewrite: { text: '', reasoning: 'AI analysis failed.' },
  metaDescriptionRewrite: { text: '', reasoning: 'AI analysis failed.' },
  h1Rewrite: { text: '', reasoning: 'AI analysis failed.' },
  overallSummary: 'AI analysis failed. SEO score and issues are still available.',
};

export async function runAnalysis(url: string, userId: string): Promise<FullAnalysisResult> {
  // Step 1: Fetch and parse (sanitization applied inside fetchAndParse)
  const scraped = await fetchAndParse(url);
  if (isScraperError(scraped)) {
    throw new ScraperError(scraped.message, scraped.code);
  }

  // Step 2: Analyze SEO signals
  const analysis = analyzePage(scraped);

  // Step 3: Call Claude for AI recommendations (non-fatal on failure)
  let recommendations: AiRecommendations = FAILED_RECOMMENDATIONS;
  let aiStatus: 'success' | 'failed' = 'failed';

  try {
    recommendations = await callClaude(analysis, scraped);
    aiStatus = 'success';
  } catch (err) {
    console.error('[analysis] Claude call failed:', err instanceof Error ? err.message : err);
  }

  // Step 4: Persist to database
  const supabase = await createClient();
  const resultPayload = {
    url,
    score: analysis.score,
    categoryScores: analysis.categoryScores,
    issues: analysis.issues,
    inferredKeyword: analysis.inferredKeyword,
    extractedElements: analysis.extractedElements,
    recommendations,
    aiStatus,
  };

  const { data, error } = await supabase
    .from('analyses')
    .insert({
      user_id: userId,
      url,
      score: analysis.score,
      result: resultPayload,
    })
    .select('id, created_at')
    .single();

  if (error ?? !data) {
    throw new Error(`Failed to save analysis: ${error?.message ?? 'unknown error'}`);
  }

  return {
    ...resultPayload,
    analysisId: data.id as string,
    createdAt: data.created_at as string,
  };
}
