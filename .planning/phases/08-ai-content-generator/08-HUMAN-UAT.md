---
status: partial
phase: 08-ai-content-generator
source: [08-VERIFICATION.md]
started: 2026-05-31T23:35:00Z
updated: 2026-05-31T23:35:00Z
---

## Current Test

[blocked — fix security gaps WR-01 and WR-02 before UAT testing]

## Security Gaps (fix first)

### 1. Competitor H2s outside `<untrusted_content>` fence
file: src/modules/content-generator/index.ts lines 102-109
expected: All scraped external content (competitor H2s, URLs) wrapped in `<untrusted_content>` delimiters
result: [pending fix]

### 2. inferredKeyword interpolated outside fence when industry=unknown
file: src/modules/content-generator/index.ts lines 93-98
expected: No scraped-data interpolation outside `<untrusted_content>` block
result: [pending fix]

## UAT Tests (after security gaps resolved)

### 1. Generate Content end-to-end flow
expected: Click "Generate Content" on analysis results page → spinner shows → FAQ items and content brief sections render after 8-15s
result: [pending]

### 2. Persisted content on page reload
expected: Generated FAQ + content brief survive page refresh (JSONB roundtrip through Supabase)
result: [pending]

### 3. IDOR cross-user access returns 404
expected: User B calling POST /api/generate-content with User A's analysisId receives 404, not content
result: [pending]

### 4. Regenerate button overwrites content
expected: Clicking "Regenerate" shows spinner, then replaces previously displayed content with new generation
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0
blocked: 2

## Gaps
