import { fetchAndParse, isScraperError } from '../scraper/index';
import { sanitizeText } from '../scraper/sanitize';
import type { CompetitorSnapshot, CompetitorData } from './types';
import type { IndustryResult, Industry, LocalServiceEntities, EcommerceEntities, RealEstateEntities } from '../vertical/types';

export type { CompetitorSnapshot, CompetitorData } from './types';

// ── Truncation helper ──────────────────────────────────────────────────────────

function trunc(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) : s;
}

// ── SerpAPI organic result shape ───────────────────────────────────────────────

interface SerpApiOrganicResult {
  link: string;
  title: string;
  snippet?: string;
}

interface SerpApiResponse {
  organic_results?: SerpApiOrganicResult[];
}

// ── Industry SERP query templates ─────────────────────────────────────────────
// These are purpose-built for SERP API discovery — DO NOT reuse playbook.keywordPatterns
// (those use tokens like {city}, {starRating} for recommendation copy, not SerpAPI calls)

const INDUSTRY_SERP_TEMPLATES: Partial<Record<Industry, string[]>> = {
  hospitality: [
    'apartament {location}',
    'nocleg {location}',
    'apartament z kominkiem {location}',
    'wynajem apartamentu {location}',
  ],
  real_estate: [
    '{property_type} {location}',
    'mieszkanie {location}',
    'dom {location}',
  ],
  local_service: [
    '{service_type} {location}',
    // '{service_name} {location}' — omitted until LocalServiceEntities exposes a distinct
    // serviceName field; using serviceType as fallback produces duplicate queries.
  ],
  ecommerce: [
    '{product}',
    '{product} kupić',
  ],
};

// Domains that always disqualify a competitor regardless of industry
const DISQUALIFYING_DOMAINS = [
  'facebook.com', 'instagram.com', 'twitter.com', 'x.com',
  'youtube.com', 'tiktok.com', 'wikipedia.org', 'lubimyczytac.pl',
  'olx.pl', 'allegro.pl', 'reddit.com', 'pinterest.com',
];

// ── Helper 1: Build SERP query candidates ─────────────────────────────────────

export function buildSerpQueries(
  industryResult: IndustryResult | undefined,
  fallbackQuery: string,
): string[] {
  if (!industryResult || industryResult.industry === 'unknown') {
    return [fallbackQuery];
  }

  const industry = industryResult.industry;
  const city = industryResult.location?.city?.toLowerCase();
  const templates = INDUSTRY_SERP_TEMPLATES[industry];

  if (!templates || templates.length === 0) {
    return [fallbackQuery];
  }

  const entities = industryResult.detectedEntities;

  // Resolve industry-specific entity tokens
  let propertyType = 'mieszkanie';
  let serviceType = '';
  let serviceName = '';
  let product = '';

  if (industry === 'real_estate') {
    const re = entities as RealEstateEntities;
    propertyType = re.propertyType?.toLowerCase() ?? 'mieszkanie';
  } else if (industry === 'local_service') {
    const ls = entities as LocalServiceEntities;
    serviceType = ls.serviceType?.toLowerCase() ?? '';
    serviceName = ls.serviceType?.toLowerCase() ?? ''; // use serviceType as serviceName fallback
  } else if (industry === 'ecommerce') {
    const ec = entities as EcommerceEntities;
    product = ec.productName?.toLowerCase() ?? ec.category?.toLowerCase() ?? '';
  }

  const candidates: string[] = [];

  for (const template of templates) {
    // Skip templates that require {location} when city is not available
    if (template.includes('{location}') && !city) continue;

    let query = template
      .replace('{location}', city ?? '')
      .replace('{property_type}', propertyType)
      .replace('{service_type}', serviceType)
      .replace('{service_name}', serviceName)
      .replace('{product}', product);

    // Skip if a required token was empty and left a gap
    query = query.trim().replace(/\s+/g, ' ');
    if (!query || query.startsWith(' ') || /\{[^}]+\}/.test(query)) continue;

    candidates.push(query);
  }

  // Always include fallback as last candidate to ensure at least one query
  if (candidates.length === 0) {
    return [fallbackQuery];
  }

  return candidates;
}

// ── Helper 2: SSRF guard ───────────────────────────────────────────────────────

export function isSafeCompetitorUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    // Protocol allowlist — fail fast before any IP checks
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;

    const host = parsed.hostname.toLowerCase();
    if (
      host === '' ||             // empty hostname (e.g. file:///etc/hosts parses to hostname='')
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host === '0.0.0.0' ||     // non-routable meta-address; maps to loopback on some systems
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      host.startsWith('172.16.') ||
      host.startsWith('172.17.') ||
      host.startsWith('172.18.') ||
      host.startsWith('172.19.') ||
      host.startsWith('172.20.') ||
      host.startsWith('172.21.') ||
      host.startsWith('172.22.') ||
      host.startsWith('172.23.') ||
      host.startsWith('172.24.') ||
      host.startsWith('172.25.') ||
      host.startsWith('172.26.') ||
      host.startsWith('172.27.') ||
      host.startsWith('172.28.') ||
      host.startsWith('172.29.') ||
      host.startsWith('172.30.') ||
      host.startsWith('172.31.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// ── Helper 3: Competitor relevance scoring ────────────────────────────────────

const OTA_DOMAINS_HOSPITALITY = [
  'booking.com', 'airbnb.com', 'airbnb.pl', 'nocowanie.pl', 'noclegi.pl',
  'trivago.com', 'hotels.com', 'expedia.com', 'agoda.com', 'hotel.info',
  'hostelworld.com', 'edomizil.pl', 'holidaycheck.pl',
];

const RE_PORTAL_DOMAINS = [
  'otodom.pl', 'domiporta.pl', 'gratka.pl', 'morizon.pl', 'nieruchomosci-online.pl',
];

const LOCAL_DIRECTORY_DOMAINS = [
  'panoramafirm.pl', 'goldenline.pl', 'yelp.com',
];

const ECOMMERCE_PLATFORM_DOMAINS = [
  'allegro.pl', 'amazon.pl', 'amazon.com', 'ceneo.pl', 'empik.com', 'morele.net',
];

const ACCOMMODATION_KEYWORDS = ['apartament', 'hotel', 'nocleg', 'wynajem', 'pokój', 'noclegi', 'hostel', 'pensjonat'];
const RE_KEYWORDS = ['apartament', 'mieszkanie', 'dom', 'nieruchomość', 'wynajem', 'sprzedaż', 'm²'];
const LOCAL_KEYWORDS = ['usługi', 'serwis', 'gabinet', 'klinika'];
const ECOMMERCE_KEYWORDS = ['kup', 'sklep', 'cena', 'produkt', 'zamów'];

export function scoreCompetitorRelevance(url: string, title: string, industry: Industry): number {
  try {
    const lowerUrl = url.toLowerCase();
    const lowerTitle = title.toLowerCase();

    // Check disqualifying domains first
    const isDisqualifying = DISQUALIFYING_DOMAINS.some(d => lowerUrl.includes(d));
    if (isDisqualifying) return 0;

    // Component 1: URL pattern match (0–60 pts)
    let urlScore = 0;

    if (industry === 'hospitality') {
      if (OTA_DOMAINS_HOSPITALITY.some(d => lowerUrl.includes(d))) {
        // OTA aggregators (booking.com, airbnb, etc.) score lower so direct-competitor
        // apartment websites rank above them — aggregators are not direct competitors.
        urlScore = 20;
      } else if (ACCOMMODATION_KEYWORDS.some(k => {
        try { return new URL(url).hostname.toLowerCase().includes(k) || new URL(url).pathname.split('/')[1]?.toLowerCase().includes(k); } catch { return false; }
      })) {
        urlScore = 60;
      } else {
        urlScore = 40;
      }
    } else if (industry === 'real_estate') {
      if (RE_PORTAL_DOMAINS.some(d => lowerUrl.includes(d))) {
        urlScore = 60;
      } else {
        urlScore = 20;
      }
    } else if (industry === 'local_service') {
      if (LOCAL_DIRECTORY_DOMAINS.some(d => lowerUrl.includes(d))) {
        urlScore = 60;
      } else {
        urlScore = 20;
      }
    } else if (industry === 'ecommerce') {
      if (ECOMMERCE_PLATFORM_DOMAINS.some(d => lowerUrl.includes(d))) {
        urlScore = 60;
      } else {
        urlScore = 20;
      }
    } else {
      // unknown industry
      urlScore = 30;
    }

    // Component 2: Title keyword match (0–30 pts)
    let titleScore = 0;

    if (industry === 'hospitality') {
      if (ACCOMMODATION_KEYWORDS.some(k => lowerTitle.includes(k))) titleScore = 30;
    } else if (industry === 'real_estate') {
      if (RE_KEYWORDS.some(k => lowerTitle.includes(k))) titleScore = 30;
    } else if (industry === 'local_service') {
      if (LOCAL_KEYWORDS.some(k => lowerTitle.includes(k))) titleScore = 30;
    } else if (industry === 'ecommerce') {
      if (ECOMMERCE_KEYWORDS.some(k => lowerTitle.includes(k))) titleScore = 30;
    }

    // Component 3: Content type (0–10 pts)
    // PDF in URL = 0 pts; otherwise 10 pts (social domains already handled above)
    const contentTypeScore = lowerUrl.endsWith('.pdf') ? 0 : 10;

    return Math.min(urlScore + titleScore + contentTypeScore, 100);
  } catch {
    return 50; // neutral on unexpected error — non-blocking
  }
}

// ── Helper 4: FAQ detection ───────────────────────────────────────────────────

const FAQ_PATTERNS = [
  /faq/i,
  /często zadawan/i,
  /(?:^|\n)\s*Q:/m,   // Q: at line start — avoids false positives like "...Q: suffix"
  /(?:^|\n)\s*A:/m,   // A: at line start — avoids false positives like "Plan A: ..."
  /pytania i odpowiedzi/i,
  /najczęściej zadawan/i,
];

export function detectFaq(h2s: string[], h3s: string[], bodyText: string): boolean {
  const allHeadings = [...h2s, ...h3s].join(' ');
  return FAQ_PATTERNS.some(p => p.test(allHeadings) || p.test(bodyText.slice(0, 2000)));
}

// ── Helper 5: Local keyword density ──────────────────────────────────────────

export function computeLocalKeywordDensity(bodyText: string, location: string | undefined, wordCount: number): number {
  if (!location || wordCount === 0) return 0;
  const locationLower = location.toLowerCase();
  const bodyLower = bodyText.toLowerCase();
  let count = 0;
  let idx = 0;
  while ((idx = bodyLower.indexOf(locationLower, idx)) !== -1) {
    count++;
    idx += locationLower.length;
  }
  return (count / wordCount) * 100;
}

// ── Main export ────────────────────────────────────────────────────────────────

export async function fetchCompetitorData(
  fallbackQuery: string,
  _userId: string,
  industryResult?: IndustryResult,
): Promise<CompetitorData | undefined> {
  try {
    // Step 1: Read shared server-side API key from env — silent skip if not configured
    const key = process.env.SERP_API_KEY;
    if (!key) {
      return undefined;
    }

    // Step 2: Build industry-aware query candidates
    const queryCandidates = buildSerpQueries(industryResult, fallbackQuery);
    const location = industryResult?.location?.city?.toLowerCase();

    // Use gl=pl&hl=pl for industry-aware queries; gl=us&hl=en for fallback path
    const isIndustryAware = industryResult && industryResult.industry !== 'unknown' && queryCandidates[0] !== fallbackQuery;
    const locale = isIndustryAware ? 'gl=pl&hl=pl' : 'gl=us&hl=en';

    // Step 3: Try each candidate query until we get results (bounded at 4 attempts)
    let organicResults: SerpApiOrganicResult[] = [];
    let usedQuery = fallbackQuery;

    for (const candidate of queryCandidates.slice(0, 4)) {
      const serpUrl = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(candidate)}&api_key=${encodeURIComponent(key)}&num=10&${locale}`;
      const serpResponse = await fetch(serpUrl, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15_000),
      });

      if (!serpResponse.ok) {
        if (serpResponse.status === 401) {
          console.error(`[competitor] SerpAPI invalid API key`);
          return undefined;
        } else if (serpResponse.status === 429) {
          console.error(`[competitor] SerpAPI rate limit reached`);
          return undefined;
        } else {
          console.error(`[competitor] SerpAPI error: ${serpResponse.status}`);
        }
        continue;
      }

      const json = (await serpResponse.json()) as SerpApiResponse;
      const results = json?.organic_results ?? [];

      if (results.length > 0) {
        organicResults = results;
        usedQuery = candidate;
        break;
      }
    }

    // Step 4: Score each organic result for relevance
    const industry = industryResult?.industry ?? 'unknown';
    const scored = organicResults
      .filter((r) => r.link && isSafeCompetitorUrl(r.link))
      .map((r) => ({
        ...r,
        relevanceScore: scoreCompetitorRelevance(r.link, r.title ?? '', industry),
      }));

    // Step 5: Filter by relevance threshold; keep top 3 minimum even if all below 40
    const RELEVANCE_THRESHOLD = 40;
    const MAX_COMPETITORS = 3;
    const sortedByScore = [...scored].sort((a, b) => b.relevanceScore - a.relevanceScore);

    let kept = sortedByScore.filter(r => r.relevanceScore >= RELEVANCE_THRESHOLD);
    if (kept.length === 0 && sortedByScore.length > 0) {
      // Minimum safeguard: keep top 3 even if all score below threshold
      kept = sortedByScore.slice(0, MAX_COMPETITORS);
    } else {
      kept = kept.slice(0, MAX_COMPETITORS);
    }

    // Step 6: Scrape each kept competitor — deep scrape for existing text fields + body metrics
    const competitors: CompetitorSnapshot[] = [];

    for (const result of kept) {
      const competitorUrl = result.link;

      // SSRF guard (double-checked — already filtered above, but guard is cheap)
      if (!isSafeCompetitorUrl(competitorUrl)) {
        console.warn(`[competitor] Skipping unsafe URL: ${competitorUrl}`);
        continue;
      }

      const scraped = await fetchAndParse(competitorUrl);

      if (isScraperError(scraped)) {
        console.warn(`[competitor] Scrape failed for ${competitorUrl}: ${scraped.message}`);
        // Non-fatal per COMP-02: include partial snapshot with only scored data
        competitors.push({
          url: competitorUrl,
          title: trunc(sanitizeText(result.title ?? ''), 2000),
          metaDescription: '',
          h1: '',
          h2s: [],
          relevanceScore: result.relevanceScore,
        });
        continue;
      }

      // Sanitize all extracted text — competitor content is untrusted external data
      const bodyMetrics = {
        wordCount: scraped.wordCount,
        hasFaq: detectFaq(scraped.h2s, scraped.h3s, scraped.bodyText),
        schemaMarkupPresent: scraped.structuredDataTypes.length > 0,
        // missingAlt (no attr) and emptyAlt (attr="") are mutually exclusive per ImageStats
        // contract — subtracting both gives images that have a non-empty alt text string.
        imageAltCount: Math.max(0, scraped.images.total - scraped.images.missingAlt - scraped.images.emptyAlt),
        h2Count: scraped.h2s.length,
        localKeywordDensity: computeLocalKeywordDensity(scraped.bodyText, location, scraped.wordCount),
      };

      const snapshot: CompetitorSnapshot = {
        url: competitorUrl,
        title: trunc(sanitizeText(scraped.title), 2000),
        metaDescription: trunc(sanitizeText(scraped.metaDescription), 2000),
        h1: trunc(sanitizeText(scraped.h1), 2000),
        h2s: scraped.h2s.slice(0, 8).map((h) => trunc(sanitizeText(h), 500)),
        relevanceScore: result.relevanceScore,
        ...bodyMetrics,
        bodySnippet: trunc(sanitizeText(scraped.bodyText), 2000),
      };

      competitors.push(snapshot);
    }

    // Step 7: Return result — even if all scrapes failed, we know the query
    return { query: usedQuery, competitors };
  } catch (err) {
    console.error('[competitor] Unexpected error:', err instanceof Error ? err.message : err);
    return undefined;
  }
}

