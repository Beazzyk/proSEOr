export interface SanitizedPage {
  url: string;
  fetchedAt: Date;
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[];
  h3s: string[];
  bodyText: string;
  wordCount: number;
  statusCode: number;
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
