import { fetchAndParse, isScraperError } from '../scraper/index';
import { sanitizeText } from '../scraper/sanitize';
import type { CompetitorSnapshot, CompetitorData } from './types';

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

// ── Main export ────────────────────────────────────────────────────────────────

export async function fetchCompetitorData(
  query: string,
  _userId: string,
): Promise<CompetitorData | undefined> {
  try {
    // Step 1: Read shared server-side API key from env — silent skip if not configured
    const key = process.env.SERP_API_KEY;

    if (!key) {
      return undefined;
    }

    // Step 2: SerpAPI SERP call
    const url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&api_key=${encodeURIComponent(key)}&num=10&gl=us&hl=en`;
    const serpResponse = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15_000),
    });

    if (!serpResponse.ok) {
      if (serpResponse.status === 401) {
        console.error(`[competitor] SerpAPI invalid API key`);
      } else if (serpResponse.status === 429) {
        console.error(`[competitor] SerpAPI rate limit reached`);
      } else {
        console.error(`[competitor] SerpAPI error: ${serpResponse.status}`);
      }
      return undefined;
    }

    const json = (await serpResponse.json()) as SerpApiResponse;

    const organicResults: SerpApiOrganicResult[] = json?.organic_results ?? [];
    const competitorUrls = organicResults
      .filter((r) => r.link)
      .slice(0, 3) // per D-02: top 3 only
      .map((r) => r.link);

    // Step 3: Scrape each competitor page
    const competitors: CompetitorSnapshot[] = [];

    for (const competitorUrl of competitorUrls) {
      const scraped = await fetchAndParse(competitorUrl);

      if (isScraperError(scraped)) {
        console.warn(`[competitor] Scrape failed for ${competitorUrl}: ${scraped.message}`);
        continue;
      }

      // Step 4: Sanitize all extracted text — competitor content is untrusted external data
      const snapshot: CompetitorSnapshot = {
        url: competitorUrl,
        title: trunc(sanitizeText(scraped.title), 2000),
        metaDescription: trunc(sanitizeText(scraped.metaDescription), 2000),
        h1: trunc(sanitizeText(scraped.h1), 2000),
        h2s: scraped.h2s.slice(0, 8).map((h) => trunc(sanitizeText(h), 500)),
      };

      competitors.push(snapshot);
    }

    // Step 5: Return result — even if all scrapes failed, we know the query
    return { query, competitors };
  } catch (err) {
    console.error('[competitor] Unexpected error:', err instanceof Error ? err.message : err);
    return undefined;
  }
}
