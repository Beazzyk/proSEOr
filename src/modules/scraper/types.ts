export type WordPressSeoPlugin = 'yoast' | 'rank-math' | 'aioseo' | 'seopress' | 'none';

export interface ImageStats {
  total: number;
  missingAlt: number;
  emptyAlt: number;
  withoutDimensions: number;
  withGenericFilenames: number;
}

export interface SanitizedPage {
  url: string;
  fetchedAt: Date;
  title: string;
  metaDescription: string;
  h1: string;
  h1Count: number;
  h2s: string[];
  h3s: string[];
  bodyText: string;
  wordCount: number;
  statusCode: number;
  isLikelyJsRendered: boolean;
  images: ImageStats;

  // Technical signals
  canonical: string;
  hasViewport: boolean;
  langAttr: string;
  robotsNoindex: boolean;

  // Open Graph — full social completeness
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  ogType: string;

  // Structured data — list of @type values found in JSON-LD
  structuredDataTypes: string[];

  // E-E-A-T signals
  publishedTime: string;
  authorName: string;

  // LCP image signals (first content image)
  lcpImageHasLazy: boolean;
  lcpImageHasFetchPriority: boolean;
  hasPreloadImage: boolean;

  // Links
  internalLinks: number;
  externalLinks: number;
  linksWithoutAnchorText: number;

  // Platform detection
  isWordPress: boolean;
  wordPressSeoPlugin: WordPressSeoPlugin;
}

export type ScraperErrorCode =
  | 'TIMEOUT'
  | 'NON_HTML'
  | 'HTTP_ERROR'
  | 'INVALID_URL'
  | 'NETWORK_ERROR';

export interface ScraperError {
  type: 'error';
  code: ScraperErrorCode;
  message: string;
  url: string;
  statusCode?: number;
}

export type ScrapeResult = SanitizedPage | ScraperError;

export function isScraperError(result: ScrapeResult): result is ScraperError {
  return (result as ScraperError).type === 'error';
}
