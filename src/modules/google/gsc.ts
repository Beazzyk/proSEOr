import type { GscSite, GscPageData, GscQueryRow } from './types';

const GSC_BASE = 'https://www.googleapis.com/webmasters/v3';

async function gscFetch<T>(path: string, accessToken: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${GSC_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GSC API error ${res.status}: ${err}`);
  }
  return res.json() as Promise<T>;
}

export async function listGscSites(accessToken: string): Promise<GscSite[]> {
  const data = await gscFetch<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>(
    '/sites',
    accessToken,
  );
  return (data.siteEntry ?? []).map((s) => ({
    siteUrl: s.siteUrl,
    permissionLevel: s.permissionLevel,
  }));
}

interface SearchAnalyticsRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

function tagOpportunity(row: Omit<GscQueryRow, 'opportunity'>): GscQueryRow['opportunity'] {
  if (row.position <= 5 && row.impressions >= 10) return 'quick_win';
  if (row.position > 5 && row.position <= 20 && row.impressions >= 5) return 'striking_distance';
  if (row.impressions >= 20 && row.ctr < 2) return 'low_ctr';
  return undefined;
}

async function querySearchAnalytics(
  accessToken: string,
  siteUrl: string,
  days: number,
  pageUrl?: string,
  limit = 25,
): Promise<GscQueryRow[]> {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - days * 24 * 3600 * 1000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const body: Record<string, unknown> = {
    startDate: fmt(startDate),
    endDate: fmt(endDate),
    dimensions: ['query'],
    rowLimit: limit,
    startRow: 0,
  };

  if (pageUrl) {
    body.dimensionFilterGroups = [{
      filters: [{ dimension: 'page', operator: 'equals', expression: pageUrl }],
    }];
  }

  const data = await gscFetch<{ rows?: SearchAnalyticsRow[] }>(
    `/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    accessToken,
    { method: 'POST', body: JSON.stringify(body) },
  );

  return (data.rows ?? []).map((r) => {
    const base = {
      query: r.keys[0] ?? '',
      clicks: Math.round(r.clicks),
      impressions: Math.round(r.impressions),
      ctr: Math.round(r.ctr * 1000) / 10,
      position: Math.round(r.position * 10) / 10,
    };
    return { ...base, opportunity: tagOpportunity(base) };
  });
}

function alternateTrailingSlash(url: string): string {
  // GSC stores URLs either with or without trailing slash — try the other form on miss
  if (url === 'https://' || url === 'http://' || url.endsWith('://')) return url;
  const qIdx = url.indexOf('?');
  const base = qIdx >= 0 ? url.slice(0, qIdx) : url;
  const qs = qIdx >= 0 ? url.slice(qIdx) : '';
  if (base.endsWith('/')) return base.slice(0, -1) + qs;
  return base + '/' + qs;
}

export async function fetchGscData(
  accessToken: string,
  siteUrl: string,
  pageUrl: string,
  days = 28,
): Promise<GscPageData> {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - days * 24 * 3600 * 1000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const [rawPageRows, siteRows] = await Promise.all([
    querySearchAnalytics(accessToken, siteUrl, days, pageUrl, 25),
    querySearchAnalytics(accessToken, siteUrl, days, undefined, 15),
  ]);

  // Retry with alternate trailing-slash form if exact URL returned no data
  const pageRows = rawPageRows.length > 0
    ? rawPageRows
    : await querySearchAnalytics(accessToken, siteUrl, days, alternateTrailingSlash(pageUrl), 25);

  const totalClicks = pageRows.reduce((s, r) => s + r.clicks, 0);
  const totalImpressions = pageRows.reduce((s, r) => s + r.impressions, 0);
  const avgCtr = totalImpressions > 0 ? Math.round((totalClicks / totalImpressions) * 1000) / 10 : 0;
  const avgPosition = pageRows.length > 0
    ? Math.round((pageRows.reduce((s, r) => s + r.position, 0) / pageRows.length) * 10) / 10
    : 0;

  return {
    siteUrl,
    topQueries: pageRows,
    siteWideTopQueries: siteRows,
    totalClicks,
    totalImpressions,
    avgCtr,
    avgPosition,
    dateRange: `${fmt(startDate)} – ${fmt(endDate)}`,
  };
}
