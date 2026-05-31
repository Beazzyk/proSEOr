import type { SanitizedPage } from '../scraper/types';
import type { AnalysisResult, CategoryScores } from './types';
import { detectIssues } from './issues';
import { inferKeyword, inferKeywords, countKeywordOccurrences } from './keywords';

export type { AnalysisResult, CategoryScores, Issue, IssueSeverity, ExtractedElements } from './types';

const MAX_CATEGORY_SCORE = 20;
const CATEGORY_COUNT = 6;
const MAX_RAW_SCORE = MAX_CATEGORY_SCORE * CATEGORY_COUNT; // 120

export function analyzePage(page: SanitizedPage, providedKeyword?: string): AnalysisResult {
  const allKeywords = inferKeywords(page.title, page.h1, page.h2s, page.bodyText, 5);
  const inferredKeyword = (providedKeyword?.trim() || allKeywords[0]) ?? '';
  // Related keywords are the remaining top terms, excluding the primary keyword
  const relatedKeywords = allKeywords.filter((kw) => kw !== inferredKeyword).slice(0, 4);

  const issues = detectIssues(page, inferredKeyword);
  const categoryScores = computeCategoryScores(page, inferredKeyword, relatedKeywords);
  const rawSum = Object.values(categoryScores).reduce((sum, v) => sum + v, 0);
  const score = Math.round((rawSum / MAX_RAW_SCORE) * 100);

  return {
    url: page.url,
    score,
    categoryScores,
    issues,
    inferredKeyword,
    relatedKeywords,
    extractedElements: {
      title: page.title,
      metaDescription: page.metaDescription,
      h1: page.h1,
      h1Count: page.h1Count,
      h2s: page.h2s,
      h3s: page.h3s,
      wordCount: page.wordCount,
      bodyText: page.bodyText,
      images: page.images,
      canonical: page.canonical,
      hasViewport: page.hasViewport,
      langAttr: page.langAttr,
      robotsNoindex: page.robotsNoindex,
      ogTitle: page.ogTitle,
      ogDescription: page.ogDescription,
      ogImage: page.ogImage,
      ogUrl: page.ogUrl,
      ogType: page.ogType,
      structuredDataTypes: page.structuredDataTypes,
      publishedTime: page.publishedTime,
      authorName: page.authorName,
      lcpImageHasLazy: page.lcpImageHasLazy,
      lcpImageHasFetchPriority: page.lcpImageHasFetchPriority,
      hasPreloadImage: page.hasPreloadImage,
      internalLinks: page.internalLinks,
      externalLinks: page.externalLinks,
      linksWithoutAnchorText: page.linksWithoutAnchorText,
      isWordPress: page.isWordPress,
      wordPressSeoPlugin: page.wordPressSeoPlugin,
    },
    analyzedAt: new Date(),
  };
}

// Returns true if the text contains the primary keyword OR any related keyword
function hasAnyKeyword(text: string, primary: string, related: string[]): boolean {
  const lower = text.toLowerCase();
  if (primary && lower.includes(primary.toLowerCase())) return true;
  return related.some((kw) => lower.includes(kw.toLowerCase()));
}

function computeCategoryScores(page: SanitizedPage, keyword: string, related: string[]): CategoryScores {
  return {
    title: scoreTitleCategory(page, keyword, related),
    metaDescription: scoreMetaCategory(page, keyword, related),
    headings: scoreHeadingsCategory(page, keyword, related),
    content: scoreContentCategory(page, keyword, related),
    technical: scoreTechnicalCategory(page),
    images: scoreImagesCategory(page),
  };
}

function scoreTitleCategory(page: SanitizedPage, keyword: string, related: string[]): number {
  let score = 0;
  if (page.title) {
    score += 8;
    const len = page.title.length;
    if (len >= 50 && len <= 60) score += 5;
    if (hasAnyKeyword(page.title, keyword, related)) score += 4;
    // Keyword near the beginning of title (first 30 chars) — Google weights it more
    if (hasAnyKeyword(page.title.slice(0, 30), keyword, related)) score += 3;
  }
  return Math.min(score, MAX_CATEGORY_SCORE);
}

function scoreMetaCategory(page: SanitizedPage, keyword: string, related: string[]): number {
  let score = 0;
  if (page.metaDescription) {
    score += 10;
    const len = page.metaDescription.length;
    if (len >= 120 && len <= 160) score += 5;
    if (hasAnyKeyword(page.metaDescription, keyword, related)) score += 5;
  }
  return score;
}

function scoreHeadingsCategory(page: SanitizedPage, keyword: string, related: string[]): number {
  if (page.isLikelyJsRendered && !page.h1 && page.h2s.length === 0) return 10;
  let score = 0;
  if (page.h1) score += 7;
  // Keyword in H1 is a strong topical signal
  if (page.h1 && hasAnyKeyword(page.h1, keyword, related)) score += 5;
  if (page.h2s.length >= 2) score += 5;
  else if (page.h2s.length === 1) score += 2;
  // Penalise multiple H1s
  if (page.h1Count > 1) score = Math.max(0, score - 3);
  return Math.min(score, MAX_CATEGORY_SCORE);
}

function scoreImagesCategory(page: SanitizedPage): number {
  const { total, missingAlt } = page.images;
  if (total === 0) return MAX_CATEGORY_SCORE;
  const missingRatio = missingAlt / total;
  if (missingRatio === 0) return 20;
  if (missingRatio <= 0.1) return 15;
  if (missingRatio <= 0.3) return 10;
  if (missingRatio <= 0.5) return 5;
  return 0;
}

function scoreContentCategory(page: SanitizedPage, keyword: string, related: string[]): number {
  if (page.isLikelyJsRendered && page.wordCount === 0) return 10;
  let score = 0;
  if (page.wordCount >= 300) score += 7;
  // Any target keyword in first 150 words — Google weights early content more heavily
  if (page.wordCount > 0) {
    const first150 = page.bodyText.split(/\s+/).slice(0, 150).join(' ');
    if (hasAnyKeyword(first150, keyword, related)) score += 5;
  }
  if (page.wordCount > 0) {
    // Use primary keyword for density; fall back to best-matching related keyword
    const allKws = keyword ? [keyword, ...related] : related;
    const bestDensity = allKws.reduce((max, kw) => {
      const density = (countKeywordOccurrences(page.bodyText, kw) / page.wordCount) * 100;
      return density > max ? density : max;
    }, 0);
    if (bestDensity >= 0.5 && bestDensity <= 3) score += 5;
    else if (bestDensity > 0) score += 2;
  }
  return Math.min(score, MAX_CATEGORY_SCORE);
}

function scoreTechnicalCategory(page: SanitizedPage): number {
  let score = 0;

  // Core basics (8 pts)
  if (page.isLikelyJsRendered) {
    if (page.title && page.metaDescription) score += 4;
  } else {
    if (page.title && page.metaDescription && page.h1) score += 4;
  }
  if (page.title && page.h1 && page.title.toLowerCase() !== page.h1.toLowerCase()) score += 2;
  if (page.metaDescription && page.title && !page.metaDescription.startsWith(page.title)) score += 2;

  // Technical SEO signals (8 pts)
  if (page.canonical) score += 2;
  if (page.hasViewport) score += 2;
  if (!page.robotsNoindex) score += 2;
  if (page.langAttr) score += 2;

  // Social + structured data (4 pts)
  if (page.ogImage) score += 1;
  if (page.ogTitle) score += 1;
  if (page.structuredDataTypes.length > 0) score += 2;

  return Math.min(score, MAX_CATEGORY_SCORE);
}
