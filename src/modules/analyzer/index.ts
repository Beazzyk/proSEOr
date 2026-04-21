import type { SanitizedPage } from '../scraper/types';
import type { AnalysisResult, CategoryScores } from './types';
import { detectIssues } from './issues';
import { inferKeyword } from './keywords';

export type { AnalysisResult, CategoryScores, Issue, IssueSeverity, ExtractedElements } from './types';

export function analyzePage(page: SanitizedPage): AnalysisResult {
  const inferredKeyword = inferKeyword(page.title, page.h1, page.h2s);
  const issues = detectIssues(page, inferredKeyword);
  const categoryScores = computeCategoryScores(page, inferredKeyword);
  const score = Object.values(categoryScores).reduce((sum, v) => sum + v, 0);

  return {
    url: page.url,
    score: Math.round(score),
    categoryScores,
    issues,
    inferredKeyword,
    extractedElements: {
      title: page.title,
      metaDescription: page.metaDescription,
      h1: page.h1,
      h2s: page.h2s,
      h3s: page.h3s,
      wordCount: page.wordCount,
    },
    analyzedAt: new Date(),
  };
}

function computeCategoryScores(page: SanitizedPage, keyword: string): CategoryScores {
  return {
    title: scoreTitleCategory(page, keyword),
    metaDescription: scoreMetaCategory(page, keyword),
    headings: scoreHeadingsCategory(page),
    content: scoreContentCategory(page, keyword),
    technical: scoreTechnicalCategory(page),
  };
}

function scoreTitleCategory(page: SanitizedPage, keyword: string): number {
  let score = 0;
  if (page.title) {
    score += 10;
    const len = page.title.length;
    if (len >= 50 && len <= 60) score += 5;
    if (keyword && page.title.toLowerCase().includes(keyword.toLowerCase())) score += 5;
  }
  return score;
}

function scoreMetaCategory(page: SanitizedPage, keyword: string): number {
  let score = 0;
  if (page.metaDescription) {
    score += 10;
    const len = page.metaDescription.length;
    if (len >= 120 && len <= 160) score += 5;
    if (keyword && page.metaDescription.toLowerCase().includes(keyword.toLowerCase())) score += 5;
  }
  return score;
}

function scoreHeadingsCategory(page: SanitizedPage): number {
  let score = 0;
  if (page.h1) score += 10;
  if (page.h1) score += 5;
  if (page.h2s.length > 0) score += 5;
  return score;
}

function scoreContentCategory(page: SanitizedPage, keyword: string): number {
  let score = 0;
  if (page.wordCount >= 300) score += 10;
  if (keyword && page.bodyText.toLowerCase().includes(keyword.toLowerCase())) score += 5;
  if (keyword && page.wordCount > 0) {
    const kwCount = (page.bodyText.toLowerCase().match(
      new RegExp(`\\b${keyword.toLowerCase()}\\b`, 'g'),
    ) ?? []).length;
    const density = (kwCount / page.wordCount) * 100;
    if (density >= 0.5 && density <= 3) score += 5;
  }
  return score;
}

function scoreTechnicalCategory(page: SanitizedPage): number {
  let score = 0;
  if (page.title && page.h1 && page.title.toLowerCase() !== page.h1.toLowerCase()) score += 5;
  if (page.metaDescription && page.title && !page.metaDescription.startsWith(page.title)) score += 5;
  if (page.title && page.metaDescription && page.h1) score += 10;
  return score;
}
