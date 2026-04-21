import * as cheerio from 'cheerio';
import { sanitizePage } from './sanitize';
import type { ScrapeResult, SanitizedPage, ScraperError } from './types';

export { isScraperError } from './types';
export type { ScrapeResult, SanitizedPage, ScraperError, ScraperErrorCode } from './types';

const USER_AGENT = 'ProSEOr/1.0 (+https://proseor.com/bot)';
const FETCH_TIMEOUT_MS = 15_000;
const MAX_BODY_TEXT_LENGTH = 8_000;
const MAX_H2S = 10;
const MAX_H3S = 10;

export async function fetchAndParse(url: string): Promise<ScrapeResult> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return {
      type: 'error',
      code: 'INVALID_URL',
      message: 'The provided URL is not valid.',
      url,
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      type: 'error',
      code: 'INVALID_URL',
      message: 'Only http:// and https:// URLs are supported.',
      url,
    };
  }

  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { 'User-Agent': USER_AGENT },
      redirect: 'follow',
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      return {
        type: 'error',
        code: 'TIMEOUT',
        message: `Request timed out after ${FETCH_TIMEOUT_MS / 1000} seconds.`,
        url,
      };
    }
    return {
      type: 'error',
      code: 'NETWORK_ERROR',
      message: err instanceof Error ? err.message : 'Network error',
      url,
    };
  }

  if (!response.ok) {
    return {
      type: 'error',
      code: 'HTTP_ERROR',
      message: `HTTP ${response.status}: ${response.statusText}`,
      url,
      statusCode: response.status,
    };
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html')) {
    return {
      type: 'error',
      code: 'NON_HTML',
      message: `Expected HTML but received: ${contentType}`,
      url,
      statusCode: response.status,
    };
  }

  const html = await response.text();
  return sanitizePage(parseHtml(html, url, response.status));
}

function parseHtml(html: string, url: string, statusCode: number): SanitizedPage {
  const stripped = html.replace(/<!--[\s\S]*?-->/g, '');
  const $ = cheerio.load(stripped);

  const title = $('title').first().text().trim();
  const metaDescription =
    $('meta[name="description"]').attr('content')?.trim() ?? '';
  const h1 = $('h1').first().text().trim();

  const h2s: string[] = [];
  $('h2').each((i, el) => {
    if (i >= MAX_H2S) return false;
    const text = $(el).text().trim();
    if (text) h2s.push(text);
  });

  const h3s: string[] = [];
  $('h3').each((i, el) => {
    if (i >= MAX_H3S) return false;
    const text = $(el).text().trim();
    if (text) h3s.push(text);
  });

  $('script, style, nav, footer, header, noscript, svg').remove();
  const rawBodyText = $('body').text();

  const normalizedBody = rawBodyText
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_BODY_TEXT_LENGTH);

  const wordCount = normalizedBody
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  return {
    url,
    fetchedAt: new Date(),
    title,
    metaDescription,
    h1,
    h2s,
    h3s,
    bodyText: normalizedBody,
    wordCount,
    statusCode,
  };
}
