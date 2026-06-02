# Phase 12: Content Gap Analysis — Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-02
**Phase:** 12-content-gap-analysis
**Areas discussed:** Competitor body text source

---

## Competitor body text source

| Option | Description | Selected |
|--------|-------------|----------|
| Store a body snippet per competitor | During competitor scraping, save a sanitized ~2000-char body snippet to CompetitorSnapshot. Extends JSONB payload by ~6k chars total but no extra fetch at analysis time. Claude gets real text to compare. | ✓ |
| Store competitor h2s + title (already there) | Use only what's already in CompetitorSnapshot: h2s[], title, h1. Claude compares headings only — no body text needed. Fast and simple, but headings-only misses topics buried in paragraphs. | |
| Re-scrape competitors at gap analysis time | Don't change CompetitorSnapshot. When building the gap analysis, fetch competitor pages again live. Adds ~3×10s latency per analysis. Works for old stored results, but doubles the scraping cost. | |

**User's choice:** Store a body snippet per competitor
**Notes:** Recommended option accepted.

---

## Snippet size

| Option | Description | Selected |
|--------|-------------|----------|
| ~2000 chars per competitor | ~6k total across 3 competitors. Enough for Claude to identify topic clusters. Stays well inside the 8k sanitization limit. | ✓ |
| ~1000 chars per competitor | ~3k total. More conservative on JSONB size. May miss topics in the lower half of pages. | |
| Full sanitized body (up to 8000 chars) | ~24k total. Maximum coverage. Larger JSONB payload and larger Claude context. | |

**User's choice:** ~2000 chars per competitor
**Notes:** Recommended option accepted.

---

## User page body text delivery

| Option | Description | Selected |
|--------|-------------|----------|
| Pass scraped directly to gap module | In runAnalysis, call the new content-gap module the same way comparison-insight already receives scraped. No change to FullAnalysisResult. Simple, consistent with existing pattern. | ✓ |
| Save bodyText to FullAnalysisResult first | Add bodyText (truncated, sanitized) to FullAnalysisResult so the gap module can read from the stored result. | |
| Use extractedElements from AnalysisResult (h1, h2s, title) | Only pass the already-extracted heading structure to Claude for the user side. | |

**User's choice:** Pass scraped directly to gap module
**Notes:** Recommended option accepted.

---

## Claude's Discretion

The following areas were not discussed — Claude has discretion within the constraints defined in CONTEXT.md:

- Missing Topics count (0–8, Zod enforced)
- Impact rating logic (Claude assigns High/Medium/Low based on industry context and competitor count)
- Topic names and rationale wording
- Panel layout details (icon choice, spacing)

## Deferred Ideas

- Showing competitor excerpts inline (quoting the exact competitor sentence)
- User marking topics as "already covered"
- Sorting/filtering topics by impact
- Running gap analysis on older stored analyses lacking bodySnippet
