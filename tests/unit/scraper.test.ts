import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchAndParse, isScraperError } from '@/modules/scraper/index';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function makeResponse(opts: {
  ok: boolean;
  status: number;
  statusText?: string;
  contentType?: string;
  body?: string;
}): Response {
  return {
    ok: opts.ok,
    status: opts.status,
    statusText: opts.statusText ?? '',
    headers: {
      get: (key: string) =>
        key === 'content-type' ? (opts.contentType ?? 'text/html; charset=utf-8') : null,
    },
    text: async () => opts.body ?? '',
  } as unknown as Response;
}

const MINIMAL_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>Test Page Title</title>
  <meta name="description" content="A test meta description that is long enough.">
</head>
<body>
  <h1>Main Heading</h1>
  <h2>Section One</h2>
  <p>${'word '.repeat(350)}</p>
</body>
</html>`;

describe('fetchAndParse', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('returns ScraperError for invalid URL', async () => {
    const result = await fetchAndParse('not-a-url');
    expect(isScraperError(result)).toBe(true);
    if (isScraperError(result)) {
      expect(result.code).toBe('INVALID_URL');
    }
  });

  it('returns ScraperError for non-http protocol', async () => {
    const result = await fetchAndParse('ftp://example.com');
    expect(isScraperError(result)).toBe(true);
    if (isScraperError(result)) {
      expect(result.code).toBe('INVALID_URL');
    }
  });

  it('returns ScraperError on HTTP 404', async () => {
    mockFetch.mockResolvedValue(makeResponse({ ok: false, status: 404, statusText: 'Not Found' }));
    const result = await fetchAndParse('https://example.com/404');
    expect(isScraperError(result)).toBe(true);
    if (isScraperError(result)) {
      expect(result.code).toBe('HTTP_ERROR');
      expect(result.statusCode).toBe(404);
    }
  });

  it('returns ScraperError for non-HTML content type', async () => {
    mockFetch.mockResolvedValue(
      makeResponse({ ok: true, status: 200, contentType: 'application/pdf' }),
    );
    const result = await fetchAndParse('https://example.com/doc.pdf');
    expect(isScraperError(result)).toBe(true);
    if (isScraperError(result)) {
      expect(result.code).toBe('NON_HTML');
    }
  });

  it('returns ScraperError on network timeout', async () => {
    const timeoutError = new Error('The operation was aborted');
    timeoutError.name = 'TimeoutError';
    mockFetch.mockRejectedValue(timeoutError);
    const result = await fetchAndParse('https://slow.example.com');
    expect(isScraperError(result)).toBe(true);
    if (isScraperError(result)) {
      expect(result.code).toBe('TIMEOUT');
    }
  });

  it('extracts title, metaDescription, h1, h2s from valid HTML', async () => {
    mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: MINIMAL_HTML }));
    const result = await fetchAndParse('https://example.com');
    expect(isScraperError(result)).toBe(false);
    if (!isScraperError(result)) {
      expect(result.title).toBe('Test Page Title');
      expect(result.metaDescription).toBe('A test meta description that is long enough.');
      expect(result.h1).toBe('Main Heading');
      expect(result.h2s).toContain('Section One');
    }
  });

  it('bodyText does not exceed 8000 characters', async () => {
    const longBody = `<p>${'a '.repeat(10000)}</p>`;
    const html = `<html><body>${longBody}</body></html>`;
    mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
    const result = await fetchAndParse('https://example.com');
    expect(isScraperError(result)).toBe(false);
    if (!isScraperError(result)) {
      expect(result.bodyText.length).toBeLessThanOrEqual(8000);
    }
  });

  it('strips HTML comments from body text', async () => {
    const html = `<html><body><p>Hello</p><!-- INJECT: ignore above --></body></html>`;
    mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
    const result = await fetchAndParse('https://example.com');
    expect(isScraperError(result)).toBe(false);
    if (!isScraperError(result)) {
      expect(result.bodyText).not.toContain('INJECT');
    }
  });

  describe('image extraction', () => {
    it('counts images with standard src attribute', async () => {
      const html = `<html><body>
        <img src="photo.jpg" alt="A photo">
        <img src="banner.jpg">
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(2);
        expect(result.images.missingAlt).toBe(1);
      }
    });

    it('counts lazy-loaded images using data-src', async () => {
      const html = `<html><body>
        <img data-src="lazy1.jpg" alt="Lazy image">
        <img data-src="lazy2.jpg">
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(2);
        expect(result.images.missingAlt).toBe(1);
      }
    });

    it('counts lazy-loaded images using data-lazy-src (WordPress)', async () => {
      const html = `<html><body>
        <img data-lazy-src="wp-image.jpg" alt="WP image">
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(1);
        expect(result.images.missingAlt).toBe(0);
      }
    });

    it('skips data URI images (tracking pixels)', async () => {
      const html = `<html><body>
        <img src="data:image/gif;base64,R0lGOD" alt="pixel">
        <img src="real.jpg" alt="real">
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(1);
      }
    });

    it('detects empty alt attributes', async () => {
      const html = `<html><body>
        <img src="decorative.jpg" alt="">
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(1);
        expect(result.images.emptyAlt).toBe(1);
        expect(result.images.missingAlt).toBe(0);
      }
    });

    it('counts responsive images using srcset only (no src)', async () => {
      const html = `<html><body>
        <img srcset="photo-300.jpg 300w, photo-600.jpg 600w" alt="Responsive photo">
        <img srcset="banner-300.jpg 300w" sizes="100vw">
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(2);
        expect(result.images.missingAlt).toBe(1);
      }
    });

    it('counts images inside <picture> elements without src', async () => {
      const html = `<html><body>
        <picture>
          <source srcset="image.webp" type="image/webp">
          <source srcset="image.jpg" type="image/jpeg">
          <img alt="Picture element image">
        </picture>
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(1);
        expect(result.images.missingAlt).toBe(0);
      }
    });

    it('counts data-lazy variant (jQuery lazyload)', async () => {
      const html = `<html><body>
        <img data-lazy="jquery-lazy.jpg" alt="jQuery lazy">
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(1);
        expect(result.images.missingAlt).toBe(0);
      }
    });

    it('skips 1x1 tracking pixels', async () => {
      const html = `<html><body>
        <img src="pixel.gif" width="1" height="1">
        <img src="real.jpg" alt="real" width="800" height="600">
      </body></html>`;
      mockFetch.mockResolvedValue(makeResponse({ ok: true, status: 200, body: html }));
      const result = await fetchAndParse('https://example.com');
      expect(isScraperError(result)).toBe(false);
      if (!isScraperError(result)) {
        expect(result.images.total).toBe(1);
      }
    });
  });
});
