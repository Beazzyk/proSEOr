import type { Ga4Property, Ga4PageData } from './types';

const ADMIN_BASE = 'https://analyticsadmin.googleapis.com/v1beta';
const DATA_BASE = 'https://analyticsdata.googleapis.com/v1beta';

async function ga4Fetch<T>(base: string, path: string, accessToken: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GA4 API error ${res.status}: ${err}`);
  }
  return res.json() as Promise<T>;
}

export async function listGa4Properties(accessToken: string): Promise<Ga4Property[]> {
  interface AccountSummary {
    propertySummaries?: { property: string; displayName: string; websiteUri?: string }[];
  }
  interface AccountSummariesResponse {
    accountSummaries?: AccountSummary[];
  }

  const data = await ga4Fetch<AccountSummariesResponse>(
    ADMIN_BASE,
    '/accountSummaries',
    accessToken,
  );

  const properties: Ga4Property[] = [];
  for (const account of data.accountSummaries ?? []) {
    for (const prop of account.propertySummaries ?? []) {
      properties.push({
        name: prop.property,
        displayName: prop.displayName,
        websiteUri: prop.websiteUri ?? '',
      });
    }
  }
  return properties;
}

export async function fetchGa4Data(
  accessToken: string,
  propertyId: string,
  pagePath: string,
  days = 28,
): Promise<Ga4PageData> {
  interface RunReportResponse {
    rows?: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[];
  }

  const body = {
    dateRanges: [{ startDate: `${days}daysAgo`, endDate: 'today' }],
    dimensions: [{ name: 'pagePath' }],
    metrics: [
      { name: 'sessions' },
      { name: 'bounceRate' },
      { name: 'averageSessionDuration' },
      { name: 'newUsers' },
    ],
    dimensionFilter: {
      filter: {
        fieldName: 'pagePath',
        stringFilter: { matchType: 'EXACT', value: pagePath },
      },
    },
    limit: 1,
  };

  const data = await ga4Fetch<RunReportResponse>(
    DATA_BASE,
    `/${propertyId}:runReport`,
    accessToken,
    { method: 'POST', body: JSON.stringify(body) },
  );

  const row = data.rows?.[0];
  const metrics = row?.metricValues ?? [];

  return {
    propertyId,
    sessions: parseInt(metrics[0]?.value ?? '0', 10),
    bounceRate: Math.round(parseFloat(metrics[1]?.value ?? '0') * 10) / 10,
    avgSessionDuration: Math.round(parseFloat(metrics[2]?.value ?? '0')),
    newUsers: parseInt(metrics[3]?.value ?? '0', 10),
    dateRange: `last ${days} days`,
  };
}
