import * as cheerio from 'cheerio';
import { sanitizePage } from './sanitize';
import type { ScrapeResult, SanitizedPage, WordPressSeoPlugin } from './types';

export { isScraperError } from './types';
export type { ScrapeResult, SanitizedPage, ScraperErrorCode } from './types';

const USER_AGENT = 'ProSEOr/1.0 (+https://proseor.com/bot)';
const FETCH_TIMEOUT_MS = 15_000;
const MAX_BODY_TEXT_LENGTH = 8_000;
const MAX_H2S = 10;
const MAX_H3S = 10;

// Generic/camera-default filenames that carry no SEO value
const GENERIC_FILENAME_RE =
  /^(img|image|photo|pic|picture|dsc|dscn|mvi|vid|pict|screen|screenshot|unnamed|untitled|tmp|temp|file|banner|bg|background|thumb|thumbnail|wp-|attachment)[_-]?\d*\.(jpg|jpeg|png|webp|gif|avif|bmp|svg)$/i;

async function fetchRenderedHtml(url: string): Promise<string> {
  const apiKey = process.env.SCRAPINGBEE_API_KEY;
  if (!apiKey) throw new Error('SCRAPINGBEE_API_KEY not set');

  const params = new URLSearchParams({
    api_key: apiKey,
    url,
    render_js: 'true',
    wait: '2000',
    block_ads: 'true',
    premium_proxy: 'false',
  });

  const res = await fetch(`https://app.scrapingbee.com/api/v1/?${params}`, {
    signal: AbortSignal.timeout(35_000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`ScrapingBee error ${res.status}: ${err}`);
  }

  return res.text();
}

export async function fetchAndParse(url: string): Promise<ScrapeResult> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { type: 'error', code: 'INVALID_URL', message: 'The provided URL is not valid.', url };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { type: 'error', code: 'INVALID_URL', message: 'Only http:// and https:// URLs are supported.', url };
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
      return { type: 'error', code: 'TIMEOUT', message: `Request timed out after ${FETCH_TIMEOUT_MS / 1000} seconds.`, url };
    }
    return { type: 'error', code: 'NETWORK_ERROR', message: err instanceof Error ? err.message : 'Network error', url };
  }

  if (!response.ok) {
    return { type: 'error', code: 'HTTP_ERROR', message: `HTTP ${response.status}: ${response.statusText}`, url, statusCode: response.status };
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html')) {
    return { type: 'error', code: 'NON_HTML', message: `Expected HTML but received: ${contentType}`, url, statusCode: response.status };
  }

  const html = await response.text();
  const firstPass = parseHtml(html, url, response.status);

  if (firstPass.isLikelyJsRendered && process.env.SCRAPINGBEE_API_KEY) {
    try {
      console.log(`[scraper] JS-rendered page detected, re-fetching via ScrapingBee: ${url}`);
      const renderedHtml = await fetchRenderedHtml(url);
      const renderedPass = parseHtml(renderedHtml, url, response.status);
      return sanitizePage({ ...renderedPass, isLikelyJsRendered: true });
    } catch (err) {
      console.error('[scraper] ScrapingBee fallback failed:', err instanceof Error ? err.message : err);
    }
  }

  return sanitizePage(firstPass);
}

// ── Image extraction ──────────────────────────────────────────────────────────

function extractImages($: ReturnType<typeof cheerio.load>) {
  let total = 0;
  let missingAlt = 0;
  let emptyAlt = 0;
  let withoutDimensions = 0;
  let withGenericFilenames = 0;

  $('img').each((_, el) => {
    // ── Resolve effective URL ──────────────────────────────────────────────────
    // Lazy-load attrs take priority — many loaders set src="data:..." as placeholder
    // and put the real URL in data-src/data-lazy-src/etc.
    // Use || (not ??) so that an empty-string src="" doesn't block the fallthrough.
    const lazySrc =
      $(el).attr('data-src') ||
      $(el).attr('data-lazy-src') ||
      $(el).attr('data-lazy') ||        // jQuery lazyload
      $(el).attr('data-original') ||    // lazysizes / lazyload.js
      $(el).attr('data-url') ||         // another common variant
      '';

    const nativeSrc = $(el).attr('src') ?? '';

    // If the only src was a placeholder data: URI with no lazy-load fallback, it is
    // a tracking pixel or inline placeholder — skip even if it has alt text.
    if (!lazySrc && nativeSrc.startsWith('data:')) return;

    // Prefer explicit lazy src; only fall back to native src when it is a real URL
    // (not a placeholder data: URI that would block detection of the lazy attrs above)
    const src = lazySrc || (nativeSrc.startsWith('data:') ? '' : nativeSrc);

    // srcset fallback — modern responsive images and <picture> fallbacks often
    // omit src entirely, putting URLs in srcset / data-srcset only
    const srcset =
      $(el).attr('srcset') ||
      $(el).attr('data-srcset') ||
      '';

    // ── Skip tracking pixels ───────────────────────────────────────────────────
    // URL-based tracking pixels (query param signals)
    if (src && /[?&](pixel|track|beacon)/i.test(src)) return;
    // 1×1 dimension tracking pixels
    const declaredW = parseInt($(el).attr('width') ?? '0', 10);
    const declaredH = parseInt($(el).attr('height') ?? '0', 10);
    if (declaredW === 1 && declaredH === 1) return;

    // ── Decide if this is a real content image ─────────────────────────────────
    const hasRealSrc   = src !== '';
    const hasSrcset    = srcset !== '';
    const inPicture    = $(el).closest('picture').length > 0;
    // Explicit alt attribute (even alt="") means the author intentionally marked
    // this as a content image — count it even if src hasn't resolved yet
    const hasAltAttr   = $(el).attr('alt') !== undefined;

    if (!hasRealSrc && !hasSrcset && !inPicture && !hasAltAttr) return;

    total++;

    // ── Alt text ───────────────────────────────────────────────────────────────
    const alt = $(el).attr('alt');
    if (alt === undefined) missingAlt++;
    else if (alt.trim() === '') emptyAlt++;

    // ── CLS: missing explicit dimensions ──────────────────────────────────────
    const hasWidth  = $(el).attr('width')  !== undefined;
    const hasHeight = $(el).attr('height') !== undefined;
    if (!hasWidth || !hasHeight) withoutDimensions++;

    // ── Filename quality ───────────────────────────────────────────────────────
    // Use src first; fall back to first URL in srcset
    const imageUrl = src || (srcset.trim().split(/[\s,]+/)[0] ?? '');
    if (imageUrl) {
      try {
        const pathname = new URL(imageUrl, 'https://example.com').pathname;
        const filename = pathname.split('/').pop() ?? '';
        if (filename && GENERIC_FILENAME_RE.test(filename)) withGenericFilenames++;
      } catch { /* ignore malformed URLs */ }
    }
  });

  return { total, missingAlt, emptyAlt, withoutDimensions, withGenericFilenames };
}

// ── LCP image signals ──────────────────────────────────────────────────────────
// Examines the first content <img> in <body> — the most likely LCP candidate.

function extractLcpSignals($: ReturnType<typeof cheerio.load>): {
  lcpImageHasLazy: boolean;
  lcpImageHasFetchPriority: boolean;
  hasPreloadImage: boolean;
} {
  const hasPreloadImage = $('link[rel="preload"][as="image"]').length > 0;
  let lcpImageHasLazy = false;
  let lcpImageHasFetchPriority = false;

  $('body img').each((_, el) => {
    const src = $(el).attr('src') ?? $(el).attr('data-src') ?? '';
    if (!src || src.startsWith('data:')) return true; // skip, continue
    // First real image found — check its loading attributes
    lcpImageHasLazy = ($(el).attr('loading') ?? '').toLowerCase() === 'lazy';
    lcpImageHasFetchPriority = ($(el).attr('fetchpriority') ?? '').toLowerCase() === 'high';
    return false; // stop iteration
  });

  return { lcpImageHasLazy, lcpImageHasFetchPriority, hasPreloadImage };
}

// ── Structured data ────────────────────────────────────────────────────────────

function extractStructuredDataTypes($: ReturnType<typeof cheerio.load>): string[] {
  const types: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const raw = $(el).text().trim();
      if (!raw) return;
      const json: unknown = JSON.parse(raw);

      const collectTypes = (obj: unknown) => {
        if (!obj || typeof obj !== 'object') return;
        if (Array.isArray(obj)) { obj.forEach(collectTypes); return; }
        const record = obj as Record<string, unknown>;
        if (record['@type']) {
          const t = record['@type'];
          if (typeof t === 'string') types.push(t);
          else if (Array.isArray(t)) types.push(...(t as string[]));
        }
        if (Array.isArray(record['@graph'])) collectTypes(record['@graph']);
      };

      collectTypes(json);
    } catch { /* Malformed JSON-LD — skip */ }
  });
  return [...new Set(types)];
}

// ── E-E-A-T signals ────────────────────────────────────────────────────────────

function extractEeaT($: ReturnType<typeof cheerio.load>): { publishedTime: string; authorName: string } {
  const publishedTime =
    $('meta[property="article:published_time"]').attr('content')?.trim() ??
    $('meta[property="datePublished"]').attr('content')?.trim() ??
    $('meta[name="date"]').attr('content')?.trim() ??
    $('time[datetime]').first().attr('datetime')?.trim() ??
    '';

  let authorName = $('meta[name="author"]').attr('content')?.trim() ?? '';

  if (!authorName) {
    $('script[type="application/ld+json"]').each((_, el) => {
      if (authorName) return false;
      try {
        const json = JSON.parse($(el).text()) as Record<string, unknown>;
        const findAuthor = (obj: Record<string, unknown>): string => {
          const author = obj['author'];
          if (!author) {
            // Walk @graph
            if (Array.isArray(obj['@graph'])) {
              for (const item of obj['@graph'] as Record<string, unknown>[]) {
                const found = findAuthor(item);
                if (found) return found;
              }
            }
            return '';
          }
          if (typeof author === 'string') return author;
          if (typeof author === 'object' && !Array.isArray(author)) {
            const a = author as Record<string, unknown>;
            if (typeof a['name'] === 'string') return a['name'];
          }
          if (Array.isArray(author) && author.length > 0) {
            const first = author[0] as Record<string, unknown>;
            if (typeof first['name'] === 'string') return first['name'];
          }
          return '';
        };
        authorName = findAuthor(json);
      } catch { /* ignore */ }
    });
  }

  return { publishedTime, authorName };
}

// ── WordPress detection ────────────────────────────────────────────────────────

function detectWordPress(
  html: string,
  $: ReturnType<typeof cheerio.load>,
): { isWordPress: boolean; wordPressSeoPlugin: WordPressSeoPlugin } {
  const generatorContent = $('meta[name="generator"]').attr('content') ?? '';
  const isWordPress =
    /WordPress/i.test(generatorContent) ||
    html.includes('/wp-content/') ||
    html.includes('/wp-includes/');

  if (!isWordPress) return { isWordPress: false, wordPressSeoPlugin: 'none' };

  const htmlLower = html.toLowerCase();
  if (/yoast/i.test(generatorContent) || htmlLower.includes('yoast') || htmlLower.includes('wpseo'))
    return { isWordPress: true, wordPressSeoPlugin: 'yoast' };
  if (/rank math/i.test(generatorContent) || htmlLower.includes('rank-math') || htmlLower.includes('rankmath'))
    return { isWordPress: true, wordPressSeoPlugin: 'rank-math' };
  if (/all in one seo/i.test(generatorContent) || htmlLower.includes('aioseo') || htmlLower.includes('all-in-one-seo'))
    return { isWordPress: true, wordPressSeoPlugin: 'aioseo' };
  if (htmlLower.includes('seopress'))
    return { isWordPress: true, wordPressSeoPlugin: 'seopress' };

  return { isWordPress: true, wordPressSeoPlugin: 'none' };
}

// ── Core HTML parser ───────────────────────────────────────────────────────────

function parseHtml(html: string, url: string, statusCode: number): SanitizedPage {
  const stripped = html.replace(/<!--[\s\S]*?-->/g, '');
  const $ = cheerio.load(stripped);

  // ── HEAD signals ────────────────────────────────────────────────────────────
  const title = $('title').first().text().trim();
  const metaDescription = $('meta[name="description"]').attr('content')?.trim() ?? '';
  const canonical = $('link[rel="canonical"]').attr('href')?.trim() ?? '';
  const hasViewport = $('meta[name="viewport"]').length > 0;
  const langAttr = $('html').attr('lang')?.trim() ?? '';
  const robotsContent = $('meta[name="robots"]').attr('content') ?? '';
  const robotsNoindex = /noindex/i.test(robotsContent);

  // Full Open Graph coverage
  const ogTitle = $('meta[property="og:title"]').attr('content')?.trim() ?? '';
  const ogDescription = $('meta[property="og:description"]').attr('content')?.trim() ?? '';
  const ogImage = $('meta[property="og:image"]').attr('content')?.trim() ?? '';
  const ogUrl = $('meta[property="og:url"]').attr('content')?.trim() ?? '';
  const ogType = $('meta[property="og:type"]').attr('content')?.trim() ?? '';

  const structuredDataTypes = extractStructuredDataTypes($);
  const { publishedTime, authorName } = extractEeaT($);
  const { isWordPress, wordPressSeoPlugin } = detectWordPress(html, $);

  // ── H1: extract + count BEFORE removing <header> ────────────────────────────
  // Many themes wrap <h1> inside <header>; count all before noise removal for duplicate detection
  const h1Count = $('h1').length;
  let h1 = $('h1').first().text().trim();
  if (!h1) {
    const rawH1 = stripped.slice(0, 50_000).match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (rawH1?.[1]) h1 = rawH1[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // ── Images + LCP: extract BEFORE removing nav/header/footer ─────────────────
  const images = extractImages($);
  const { lcpImageHasLazy, lcpImageHasFetchPriority, hasPreloadImage } = extractLcpSignals($);

  // ── Links: extract BEFORE removing noise ────────────────────────────────────
  let internalLinks = 0;
  let externalLinks = 0;
  let linksWithoutAnchorText = 0;
  const pageHost = new URL(url).hostname;

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') ?? '';
    if (!href || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:') || href === '#') return;

    const anchorText = $(el).text().trim();
    const hasImage = $(el).find('img').length > 0;
    if (!anchorText && !hasImage) linksWithoutAnchorText++;

    try {
      const absolute = href.startsWith('http')
        ? href
        : `https://${pageHost}${href.startsWith('/') ? href : `/${href}`}`;
      const hrefHost = new URL(absolute).hostname;
      if (hrefHost === pageHost || hrefHost.endsWith(`.${pageHost}`)) internalLinks++;
      else externalLinks++;
    } catch {
      internalLinks++;
    }
  });

  // ── Remove noise AFTER extracting all pre-removal signals ───────────────────
  $('script, style, nav, footer, header, noscript, svg, [aria-hidden="true"]').remove();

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

  const contentEl =
    $('main').first().text().trim() ||
    $('article').first().text().trim() ||
    $('[role="main"]').first().text().trim() ||
    $('body').text().trim();

  const normalizedBody = contentEl.replace(/\s+/g, ' ').trim().slice(0, MAX_BODY_TEXT_LENGTH);
  const wordCount = normalizedBody.split(/\s+/).filter((w) => w.length > 0).length;

  const hasStaticMeta = !!(title || metaDescription);
  const hasNoContent = wordCount === 0 && !h1 && h2s.length === 0;
  const hasJsFrameworkRoot =
    $('[id="__next"], [id="root"], [id="app"], [data-reactroot]').length > 0 ||
    html.includes('__NEXT_DATA__') ||
    html.includes('window.__nuxt__') ||
    html.includes('data-v-app');

  const isLikelyJsRendered = hasStaticMeta && hasNoContent && hasJsFrameworkRoot;

  return {
    url,
    fetchedAt: new Date(),
    title,
    metaDescription,
    h1,
    h1Count,
    h2s,
    h3s,
    bodyText: normalizedBody,
    wordCount,
    statusCode,
    isLikelyJsRendered,
    images,
    canonical,
    hasViewport,
    langAttr,
    robotsNoindex,
    ogTitle,
    ogDescription,
    ogImage,
    ogUrl,
    ogType,
    structuredDataTypes,
    publishedTime,
    authorName,
    lcpImageHasLazy,
    lcpImageHasFetchPriority,
    hasPreloadImage,
    internalLinks,
    externalLinks,
    linksWithoutAnchorText,
    isWordPress,
    wordPressSeoPlugin,
  };
}
