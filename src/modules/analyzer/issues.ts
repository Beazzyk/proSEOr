import type { Issue } from './types';
import type { SanitizedPage } from '../scraper/types';

const THIN_CONTENT_THRESHOLD = 300;
const TITLE_MIN = 40;
const TITLE_MAX = 60;
const META_MIN = 100;
const META_MAX = 160;

export function detectIssues(page: SanitizedPage, inferredKeyword: string): Issue[] {
  const issues: Issue[] = [];
  let id = 1;

  const push = (
    severity: Issue['severity'],
    field: string,
    message: string,
  ) => issues.push({ id: `issue-${id++}`, severity, field, message });

  // --- TITLE ---
  if (!page.title) {
    push('Critical', 'title', 'Page is missing a title tag.');
  } else {
    if (page.title.length < TITLE_MIN) {
      push('Warning', 'title', `Title is too short (${page.title.length} chars). Aim for ${TITLE_MIN}–${TITLE_MAX} characters.`);
    } else if (page.title.length > TITLE_MAX) {
      push('Warning', 'title', `Title is too long (${page.title.length} chars). Keep it under ${TITLE_MAX} characters.`);
    }
  }

  // --- META DESCRIPTION ---
  if (!page.metaDescription) {
    push('Critical', 'metaDescription', 'Page is missing a meta description.');
  } else {
    if (page.metaDescription.length < META_MIN) {
      push('Warning', 'metaDescription', `Meta description is too short (${page.metaDescription.length} chars). Aim for ${META_MIN}–${META_MAX} characters.`);
    } else if (page.metaDescription.length > META_MAX) {
      push('Warning', 'metaDescription', `Meta description is too long (${page.metaDescription.length} chars). Keep it under ${META_MAX} characters.`);
    }
  }

  // --- H1 ---
  if (!page.h1) {
    push('Critical', 'h1', 'Page is missing an H1 heading.');
  }

  // --- CONTENT ---
  if (page.wordCount < THIN_CONTENT_THRESHOLD) {
    push('Critical', 'content', `Thin content: only ${page.wordCount} words. Aim for at least ${THIN_CONTENT_THRESHOLD} words.`);
  }

  // --- HEADINGS ---
  if (page.h2s.length === 0) {
    push('Warning', 'headings', 'No H2 headings found. Add subheadings to improve structure.');
  }

  // --- KEYWORD ---
  if (inferredKeyword && page.title) {
    const kw = inferredKeyword.toLowerCase();
    if (!page.title.toLowerCase().includes(kw)) {
      push('Info', 'title', `Target keyword "${inferredKeyword}" not found in title tag.`);
    }
    const kwCount = (page.bodyText.toLowerCase().match(new RegExp(`\\b${kw}\\b`, 'g')) ?? []).length;
    const density = page.wordCount > 0 ? (kwCount / page.wordCount) * 100 : 0;
    if (density < 0.5) {
      push('Info', 'content', `Keyword "${inferredKeyword}" density is too low (${density.toFixed(1)}%). Aim for 0.5–3%.`);
    } else if (density > 3) {
      push('Info', 'content', `Keyword "${inferredKeyword}" density may be too high (${density.toFixed(1)}%). Aim for 0.5–3%.`);
    }
  }

  // --- TECHNICAL ---
  if (page.title && page.h1 && page.title.toLowerCase() === page.h1.toLowerCase()) {
    push('Info', 'technical', 'Title tag and H1 are identical. Consider differentiating them.');
  }

  return issues;
}
