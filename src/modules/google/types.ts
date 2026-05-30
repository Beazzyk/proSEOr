export interface GoogleTokens {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date;
  scopes: string;
}

export interface GscSite {
  siteUrl: string;
  permissionLevel: string;
}

export interface GscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  opportunity?: 'quick_win' | 'striking_distance' | 'low_ctr';
}

export interface GscPageData {
  siteUrl: string;
  topQueries: GscQueryRow[];
  siteWideTopQueries: GscQueryRow[];
  totalClicks: number;
  totalImpressions: number;
  avgCtr: number;
  avgPosition: number;
  dateRange: string;
}

export interface Ga4Property {
  name: string;        // "properties/123456789"
  displayName: string;
  websiteUri: string;
}

export interface Ga4PageData {
  propertyId: string;
  sessions: number;
  bounceRate: number;
  avgSessionDuration: number;
  newUsers: number;
  dateRange: string;
}

export interface GoogleAnalyticsData {
  gsc: GscPageData | null;
  ga4: Ga4PageData | null;
}
