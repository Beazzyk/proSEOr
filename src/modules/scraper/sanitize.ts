import sanitizeHtml from 'sanitize-html';
import type { SanitizedPage } from './types';

// Invisible/control Unicode characters that could be used for prompt injection
const INVISIBLE_UNICODE_RE = /[\x00-\x1F\u200B\u200C\u200D\uFEFF]/g;

/**
 * Strip all HTML tags and invisible Unicode from a string.
 * Zero allowedTags — output is plain text only.
 */
export function sanitizeText(raw: string): string {
  if (!raw) return '';

  // Step 1: sanitize-html strips all tags (including script, style, comments)
  const noHtml = sanitizeHtml(raw, {
    allowedTags: [],
    allowedAttributes: {},
  });

  // Step 2: Remove invisible Unicode characters
  return noHtml.replace(INVISIBLE_UNICODE_RE, '').trim();
}

/**
 * Sanitize all text fields of a SanitizedPage.
 * Returns a new object — does not mutate the input.
 */
export function sanitizePage(page: SanitizedPage): SanitizedPage {
  return {
    ...page,
    title: sanitizeText(page.title),
    metaDescription: sanitizeText(page.metaDescription),
    h1: sanitizeText(page.h1),
    h2s: page.h2s.map(sanitizeText),
    h3s: page.h3s.map(sanitizeText),
    bodyText: sanitizeText(page.bodyText),
  };
}
