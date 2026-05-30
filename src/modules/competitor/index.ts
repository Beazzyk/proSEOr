import { createClient } from '@/lib/supabase/server';
import { fetchAndParse, isScraperError } from '../scraper/index';
import { sanitizeText } from '../scraper/sanitize';
import type { CompetitorSnapshot, CompetitorData } from './types';

export type { CompetitorSnapshot, CompetitorData } from './types';

// ── Truncation helper ──────────────────────────────────────────────────────────

function trunc(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) : s;
}

// ── DataForSEO SERP response shape ─────────────────────────────────────────────

interface DataForSeoItem {
  type: string;
  url: string;
  title: string;
  description: string;
}

interface DataForSeoResponse {
  tasks?: Array<{
    result?: Array<{
      items?: DataForSeoItem[];
    }>;
  }>;
}

// ── Main export ────────────────────────────────────────────────────────────────

export async function fetchCompetitorData(
  query: string,
  userId: string,
): Promise<CompetitorData | undefined> {
  try {
    // Step 1: Credential fetch — non-fatal, return undefined if not configured
    const supabase = await createClient();
    const { data: serpSettings } = await supabase
      .from('user_serp_settings')
      .select('dataforseo_login, dataforseo_key')
      .eq('user_id', userId)
      .single();

    const login = serpSettings?.dataforseo_login;
    const key = serpSettings?.dataforseo_key;

    if (!login || !key) {
      // No credentials configured — silent skip
      return undefined;
    }

    // Step 2: DataForSEO SERP call
    const authHeader = `Basic ${Buffer.from(`${login}:${key}`).toString('base64')}`;
    const serpResponse = await fetch(
      'https://api.dataforseo.com/v3/serp/google/organic/live/regular',
      {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          {
            keyword: query,
            location_code: 2840,
            language_code: 'en',
            depth: 10,
          },
        ]),
        signal: AbortSignal.timeout(30_000),
      },
    );

    if (!serpResponse.ok) {
      if (serpResponse.status === 429) {
        console.error(`[competitor] DataForSEO rate limit (429) for user ${userId}`);
      } else {
        console.error(`[competitor] DataForSEO API error: ${serpResponse.status}`);
      }
      return undefined;
    }

    const json = (await serpResponse.json()) as DataForSeoResponse;

    const items: DataForSeoItem[] = json?.tasks?.[0]?.result?.[0]?.items ?? [];
    const organicUrls = items
      .filter((item) => item.type === 'organic')
      .slice(0, 3) // per D-02: top 3 only
      .map((item) => item.url);

    // Step 3: Scrape each competitor page
    const competitors: CompetitorSnapshot[] = [];

    for (const competitorUrl of organicUrls) {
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
