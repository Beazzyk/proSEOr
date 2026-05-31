import type { WordPressSeoPlugin } from '../scraper/types';

export type IssueSeverity = 'Critical' | 'Warning' | 'Info';

export interface Issue {
  id: string;
  severity: IssueSeverity;
  field: string;
  message: string;
  suggestion?: string;
}

export interface ExtractedElements {
  title: string;
  metaDescription: string;
  h1: string;
  h1Count: number;
  h2s: string[];
  h3s: string[];
  wordCount: number;
  /** Body text excerpt stored for downstream AI content generation prompts */
  bodyText?: string;
  images: {
    total: number;
    missingAlt: number;
    emptyAlt: number;
    withoutDimensions: number;
    withGenericFilenames: number;
  };

  // Technical
  canonical: string;
  hasViewport: boolean;
  langAttr: string;
  robotsNoindex: boolean;

  // Open Graph
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  ogType: string;

  // Structured data
  structuredDataTypes: string[];

  // E-E-A-T
  publishedTime: string;
  authorName: string;

  // LCP
  lcpImageHasLazy: boolean;
  lcpImageHasFetchPriority: boolean;
  hasPreloadImage: boolean;

  // Links
  internalLinks: number;
  externalLinks: number;
  linksWithoutAnchorText: number;

  // Platform
  isWordPress: boolean;
  wordPressSeoPlugin: WordPressSeoPlugin;
}

export interface CategoryScores {
  title: number;
  metaDescription: number;
  headings: number;
  content: number;
  technical: number;
  images: number;
}

export interface AnalysisResult {
  url: string;
  score: number;
  categoryScores: CategoryScores;
  issues: Issue[];
  inferredKeyword: string;
  relatedKeywords: string[];
  extractedElements: ExtractedElements;
  analyzedAt: Date;
}
