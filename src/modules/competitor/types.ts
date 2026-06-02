export interface CompetitorSnapshot {
  // Existing fields (Phase 7) — unchanged
  url: string;
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[]; // up to 8, per D-03

  // New fields (Phase 10) — relevanceScore required; body metrics optional (may be absent on scrape failure or old DB rows)
  relevanceScore: number; // 0–100; assigned by scoreCompetitorRelevance before deep scrape
  wordCount?: number; // body text word count (sampled — scraper truncates body to ~8k chars)
  hasFaq?: boolean; // FAQ section detected by H2/H3/body heading patterns
  schemaMarkupPresent?: boolean; // true if any JSON-LD @type found on page
  imageAltCount?: number; // count of images with non-empty alt text
  h2Count?: number; // number of H2 headings (capped at 10 by scraper — use as relative signal only)
  localKeywordDensity?: number; // 0.0–100.0 — (location occurrences / wordCount) × 100
  bodySnippet?: string; // New field (Phase 12) — sanitized plain text, ~2000 chars
}

export interface CompetitorData {
  query: string; // the SERP query used for discovery
  competitors: CompetitorSnapshot[]; // always ≤ 3, per D-02
}
