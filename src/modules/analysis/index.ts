import { fetchAndParse, isScraperError } from '../scraper/index';
import { analyzePage } from '../analyzer/index';
import { callClaude } from '../ai/index';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { getValidAccessToken, fetchGscData, fetchGa4Data } from '../google/index';
import { detectIndustry } from '../vertical/index';
import { fetchCompetitorData } from '../competitor/index';
import { computeKeywordPriorities, callClaudeForActionPlan } from '../action-plan/index';
import type { ActionPlan } from '../action-plan/types';
import { computeCompetitorComparison, callClaudeForComparison } from '../comparison-insight/index';
import type { ComparisonInsight, CompetitorComparison } from '../comparison-insight/types';
import { callClaudeForGapAnalysis } from '../content-gap/index';
import type { ContentGapAnalysis } from '../content-gap/types';
import type { FullAnalysisResult } from './types';
import type { AiRecommendations } from '../ai/types';
import type { GoogleAnalyticsData } from '../google/types';
import type { IndustryResult } from '../vertical/types';
import type { CompetitorData } from '../competitor/types';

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
  keywordProposals: [],
};

async function fetchGoogleData(url: string, userId: string): Promise<GoogleAnalyticsData | undefined> {
  try {
    const accessToken = await getValidAccessToken(userId);
    if (!accessToken) return undefined;

    const supabase = await createClient();
    const { data: googleSettings } = await supabase
      .from('user_google_settings')
      .select('gsc_site_url, ga4_property_id')
      .eq('user_id', userId)
      .single();

    const [gscResult, ga4Result] = await Promise.allSettled([
      googleSettings?.gsc_site_url
        ? fetchGscData(accessToken, googleSettings.gsc_site_url as string, url)
        : Promise.resolve(null),
      googleSettings?.ga4_property_id
        ? fetchGa4Data(accessToken, googleSettings.ga4_property_id as string, new URL(url).pathname)
        : Promise.resolve(null),
    ]);

    return {
      gsc: gscResult.status === 'fulfilled' ? gscResult.value : null,
      ga4: ga4Result.status === 'fulfilled' ? ga4Result.value : null,
    };
  } catch (err) {
    console.error('[analysis] Google data fetch failed:', err instanceof Error ? err.message : err);
    return undefined;
  }
}

export async function runAnalysis(url: string, userId: string, targetKeyword?: string): Promise<FullAnalysisResult> {
  // Step 1: Scrape + Google data in parallel — Google data informs keyword selection
  const [scraped, googleData] = await Promise.all([
    fetchAndParse(url),
    fetchGoogleData(url, userId),
  ]);

  if (isScraperError(scraped)) {
    throw new ScraperError(scraped.message, scraped.code);
  }

  // Step 2: Use top GSC query as keyword when not explicitly provided
  const keyword = targetKeyword ?? googleData?.gsc?.topQueries[0]?.query;

  // Step 3: Analyze SEO signals with real keyword from GSC (or inferred if unavailable)
  const analysis = analyzePage(scraped, keyword);

  // Step 3a: Detect industry vertical (non-fatal — unknown industry is a valid result)
  let industryResult: IndustryResult | undefined;
  try {
    industryResult = await detectIndustry(scraped, analysis);
  } catch (err) {
    console.error('[analysis] Industry detection failed:', err instanceof Error ? err.message : err);
  }

  // Step 3b: Fetch competitor data (non-fatal — uses resolved keyword from GSC or inferred)
  let competitorData: CompetitorData | undefined;
  try {
    const serpQuery =
      googleData?.gsc?.topQueries.find(q => q.opportunity === 'striking_distance')?.query
      ?? googleData?.gsc?.topQueries[0]?.query
      ?? analysis.inferredKeyword;

    if (serpQuery) {
      competitorData = await fetchCompetitorData(serpQuery, userId, industryResult);
    }
  } catch (err) {
    console.error('[analysis] Competitor data fetch failed:', err instanceof Error ? err.message : err);
  }

  // Step 4: Call Claude for AI recommendations (non-fatal on failure)
  let recommendations: AiRecommendations = FAILED_RECOMMENDATIONS;
  let aiStatus: 'success' | 'failed' = 'failed';
  let aiError: string | undefined;

  try {
    recommendations = await callClaude(analysis, scraped, googleData, industryResult, competitorData);
    aiStatus = 'success';
  } catch (err) {
    aiError = err instanceof Error ? err.message : String(err);
    console.error('[analysis] Claude call failed:', aiError);
  }

  // Step 4a: Compute keyword priorities (pure computation — always succeeds, no I/O)
  const enrichedKeywordProposals = computeKeywordPriorities(
    recommendations.keywordProposals,
    googleData?.gsc ?? null,
  );

  // Step 4b: Call Claude for AI Action Plan (non-fatal — failure must not break analysis)
  let actionPlan: ActionPlan | undefined;
  try {
    actionPlan = await callClaudeForActionPlan({
      url,
      score: analysis.score,
      categoryScores: analysis.categoryScores,
      issues: analysis.issues,
      inferredKeyword: analysis.inferredKeyword,
      relatedKeywords: analysis.relatedKeywords,
      extractedElements: analysis.extractedElements,
      recommendations: { ...recommendations, keywordProposals: enrichedKeywordProposals },
      aiStatus,
      ...(googleData ? { googleData } : {}),
      ...(industryResult ? { industryResult } : {}),
      ...(competitorData ? { competitorData } : {}),
      // analysisId and createdAt not available yet — use temporary values; the real ones are on the DB row
      analysisId: '',
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[analysis] Action plan call failed:', err instanceof Error ? err.message : err);
  }

  // Step 4c: Competitor comparison insight (non-fatal — failure must not break analysis)
  let comparisonInsight: ComparisonInsight | undefined;
  let competitorComparison: CompetitorComparison | undefined;
  if (competitorData && competitorData.competitors.length > 0) {
    try {
      competitorComparison = computeCompetitorComparison(scraped, competitorData, industryResult);
      comparisonInsight = await callClaudeForComparison(competitorComparison, industryResult);
    } catch (err) {
      console.error('[analysis] Competitor comparison failed:', err instanceof Error ? err.message : err);
    }
  }

  // Step 4d: Content gap analysis (non-fatal — failure must not break analysis)
  let contentGapAnalysis: ContentGapAnalysis | undefined;
  if (
    competitorData &&
    competitorData.competitors.length > 0 &&
    competitorData.competitors.some((c) => c.bodySnippet)
  ) {
    try {
      contentGapAnalysis = await callClaudeForGapAnalysis(scraped, competitorData, industryResult);
    } catch (err) {
      console.error('[analysis] Content gap analysis failed:', err instanceof Error ? err.name : String(err));
    }
  }

  // Step 5: Persist to database — use service client to bypass RLS for server-side writes
  const supabase = await createServiceClient();
  const resultPayload = {
    url,
    score: analysis.score,
    categoryScores: analysis.categoryScores,
    issues: analysis.issues,
    inferredKeyword: analysis.inferredKeyword,
    relatedKeywords: analysis.relatedKeywords,
    extractedElements: analysis.extractedElements,
    recommendations: { ...recommendations, keywordProposals: enrichedKeywordProposals },
    aiStatus,
    ...(aiError ? { aiError } : {}),
    ...(googleData ? { googleData } : {}),
    ...(scraped.isLikelyJsRendered ? { isJsRendered: true } : {}),
    ...(industryResult ? { industryResult } : {}),
    ...(competitorData ? { competitorData } : {}),
    ...(actionPlan ? { actionPlan } : {}),
    ...(comparisonInsight ? { comparisonInsight } : {}),
    ...(competitorComparison ? { competitorComparison } : {}),
    ...(contentGapAnalysis ? { contentGapAnalysis } : {}),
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
