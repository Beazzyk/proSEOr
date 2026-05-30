export interface CompetitorSnapshot {
  url: string;
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[]; // up to 8, per D-03
}

export interface CompetitorData {
  query: string; // the SERP query used for discovery
  competitors: CompetitorSnapshot[]; // always ≤ 3, per D-02
}
