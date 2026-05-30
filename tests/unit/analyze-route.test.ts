import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/modules/auth/index', () => ({
  getSession: vi.fn(),
}));

vi.mock('@/modules/analysis/index', () => ({
  runAnalysis: vi.fn(),
  ScraperError: class ScraperError extends Error {
    code: string;
    constructor(msg: string, code: string) {
      super(msg);
      this.name = 'ScraperError';
      this.code = code;
    }
  },
}));

import { POST } from '@/app/api/analyze/route';
import { getSession } from '@/modules/auth/index';
import { runAnalysis } from '@/modules/analysis/index';

const mockGetSession = vi.mocked(getSession);
const mockRunAnalysis = vi.mocked(runAnalysis);

const MOCK_USER = { id: 'user-123', email: 'test@example.com' };

const MOCK_RESULT = {
  analysisId: 'abc-123',
  url: 'https://example.com',
  score: 75,
  categoryScores: { title: 15, metaDescription: 15, headings: 20, content: 15, technical: 10, images: 20 },
  issues: [],
  inferredKeyword: 'seo',
  relatedKeywords: [],
  extractedElements: {
    title: 'Test', metaDescription: 'Test', h1: 'Test', h1Count: 1,
    h2s: [], h3s: [], wordCount: 350,
    images: { total: 0, missingAlt: 0, emptyAlt: 0, withoutDimensions: 0, withGenericFilenames: 0 },
    canonical: 'https://example.com', hasViewport: true, langAttr: 'en',
    robotsNoindex: false, ogTitle: '', ogDescription: '', ogImage: '', ogUrl: '', ogType: '',
    structuredDataTypes: [], publishedTime: '', authorName: '',
    lcpImageHasLazy: false, lcpImageHasFetchPriority: false, hasPreloadImage: false,
    internalLinks: 0, externalLinks: 0, linksWithoutAnchorText: 0,
    isWordPress: false, wordPressSeoPlugin: 'none' as const,
  },
  recommendations: {
    titleRewrite: { text: 'Better Title', reasoning: 'More keywords.' },
    metaDescriptionRewrite: { text: 'Better meta.', reasoning: 'More CTR.' },
    h1Rewrite: { text: 'Better H1', reasoning: 'Keyword aligned.' },
    overallSummary: 'Good page.',
    keywordProposals: [],
  },
  aiStatus: 'success' as const,
  createdAt: new Date().toISOString(),
};

function makeRequest(body: unknown): Request {
  return new Request('http://localhost/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/analyze', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 for localhost URL (SSRF)', async () => {
    mockGetSession.mockResolvedValue(MOCK_USER as never);
    const req = makeRequest({ url: 'http://localhost:3000' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json() as { code: string };
    expect(json.code).toBe('INVALID_URL');
  });

  it('returns 400 for private IP (SSRF)', async () => {
    mockGetSession.mockResolvedValue(MOCK_USER as never);
    const req = makeRequest({ url: 'http://192.168.1.1' });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 for invalid URL format', async () => {
    mockGetSession.mockResolvedValue(MOCK_USER as never);
    const req = makeRequest({ url: 'not-a-url' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json() as { code: string };
    expect(json.code).toBe('INVALID_INPUT');
  });

  it('returns 200 with analysis result on success', async () => {
    mockGetSession.mockResolvedValue(MOCK_USER as never);
    mockRunAnalysis.mockResolvedValue(MOCK_RESULT);
    const req = makeRequest({ url: 'https://example.com' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json() as typeof MOCK_RESULT;
    expect(json.analysisId).toBe('abc-123');
    expect(json.score).toBe(75);
  });

  it('returns 401 when not authenticated', async () => {
    mockGetSession.mockResolvedValue(null);
    const req = makeRequest({ url: 'https://example.com' });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });
});
