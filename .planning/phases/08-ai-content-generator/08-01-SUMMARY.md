---
phase: 08-ai-content-generator
plan: "01"
subsystem: ai
tags: [claude, zod, anthropic, content-generation, faq, tool_use, prompt-injection]

# Dependency graph
requires:
  - phase: 07-competitor-context
    provides: CompetitorData with competitors[].h2s used in buildContentPrompt
  - phase: 06-vertical-context
    provides: IndustryPlaybook.faqTemplates used in buildContentPrompt; loadPlaybook() export
  - phase: 03-ai-engine
    provides: AiOutputError class reused; forced tool_use + Zod safeParse pattern followed

provides:
  - ContentGeneratorOutputSchema (FaqItemSchema, ContentSectionSchema) — enforces 5-10 faqItems, 4-8 sections
  - callClaudeForContent(FullAnalysisResult) — generates FAQ + content brief via Claude forced tool_use
  - buildContentPrompt(FullAnalysisResult) — builds injection-safe user message with playbook seeds + competitor H2s
  - POST /api/generate-content — auth + IDOR-safe route that generates and JSONB-patches analysis result
  - generatedContent? field on FullAnalysisResult and ExtractedElements.bodyText? for downstream use

affects: [08-02-frontend, future-phases-reading-generatedContent]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - forced tool_use with inline input_schema (not zod-to-json-schema) for content generation
    - JSONB spread pattern { ...existingResult, generatedContent } to avoid clobbering existing fields
    - entity variable substitution via template.replace(/\{(\w+)\}/g, ...) in playbook faq templates
    - IDOR prevention via double .eq('id').eq('user_id') returning 404 on mismatch

key-files:
  created:
    - src/modules/content-generator/types.ts
    - src/modules/content-generator/index.ts
    - src/app/api/generate-content/route.ts
    - tests/unit/content-generator.test.ts
  modified:
    - src/modules/analysis/types.ts
    - src/modules/analyzer/types.ts
    - src/modules/analyzer/index.ts

key-decisions:
  - "max_tokens: 3000 for content generation (vs 2048 for SEO recommendations) — FAQ + brief needs more tokens"
  - "bodyText added to ExtractedElements (optional) and populated in analyzePage so callClaudeForContent can access it from FullAnalysisResult without requiring SanitizedPage"
  - "404 returned on IDOR miss (not 403) to avoid confirming ID existence to attacker (T-08-01)"
  - "Generic FAQ seeds for unknown industry: 3 hardcoded sentences with inferredKeyword interpolated"

patterns-established:
  - "Content generation module mirrors ai/index.ts structure: same MODEL constant, AI_TIMEOUT_MS, forced tool_use, safeParse pattern"
  - "Static system prompt (no interpolation) with explicit injection guard text"
  - "Untrusted content always inside <untrusted_content> XML tags in user message only"

requirements-completed: [GEN-01, GEN-02, GEN-04, GEN-05, GEN-06]

# Metrics
duration: 6min
completed: 2026-05-31
---

# Phase 8 Plan 01: AI Content Generator Backend Summary

**Claude-powered FAQ and content brief generator via forced tool_use with Zod-validated output, IDOR-safe API route, and injection-protected prompt builder seeded with vertical playbook templates and competitor H2s**

## Performance

- **Duration:** 6 min
- **Started:** 2026-05-31T22:54:00Z
- **Completed:** 2026-05-31T23:00:00Z
- **Tasks:** 3 (TDD: RED + GREEN for Tasks 1-2, direct implementation for Task 3)
- **Files modified:** 7

## Accomplishments

- Zod schemas enforcing 5-10 faqItems and 4-8 contentBrief.sections — rejects out-of-range Claude output at the boundary
- `callClaudeForContent()` follows exact same pattern as `callClaude()` (forced tool_use, AbortSignal.timeout, safeParse validation, AiOutputError throws)
- `buildContentPrompt()` injects vertical playbook faqTemplates with entity substitution, competitor H2s as content gap signals, and wraps page body in `<untrusted_content>` tags
- POST /api/generate-content with full IDOR protection (double `.eq()` ownership check, 404 on mismatch) and JSONB spread to prevent clobbering existing analysis fields

## Task Commits

Each task was committed atomically:

1. **Task 1: Content generator types + test RED phase** - `9f6f2d8` (test)
2. **Task 2: callClaudeForContent + buildContentPrompt GREEN** - `fba7d57` (feat)
3. **Task 3: POST /api/generate-content route** - `46ed6e7` (feat)

## Files Created/Modified

- `src/modules/content-generator/types.ts` - FaqItemSchema, ContentSectionSchema, ContentGeneratorOutputSchema, ContentGeneratorOutput type
- `src/modules/content-generator/index.ts` - callClaudeForContent(), buildContentPrompt(), static SYSTEM_PROMPT, inline tool input schema
- `src/app/api/generate-content/route.ts` - POST handler with auth, UUID validation, IDOR check, Claude call, JSONB spread update
- `tests/unit/content-generator.test.ts` - 12 unit tests (GEN-01 through GEN-07 + boundary cases)
- `src/modules/analysis/types.ts` - Added generatedContent?: ContentGeneratorOutput to FullAnalysisResult
- `src/modules/analyzer/types.ts` - Added bodyText?: string to ExtractedElements (Rule 1 fix)
- `src/modules/analyzer/index.ts` - Populate bodyText in analyzePage extracted elements (Rule 1 fix)

## Decisions Made

- `max_tokens: 3000` for content generation (higher than 2048 for SEO recommendations) — FAQ + content brief requires more output space
- `bodyText` added as optional field to `ExtractedElements` so `FullAnalysisResult` carries it without requiring `SanitizedPage` in the content generation layer
- Return 404 (not 403) on IDOR ownership mismatch per T-08-01 threat register to avoid confirming ID existence

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Added bodyText to ExtractedElements and populated in analyzePage**
- **Found during:** Task 2 (implementing buildContentPrompt)
- **Issue:** Plan references `result.extractedElements.bodyText` but `ExtractedElements` type did not have this field — only `SanitizedPage` had bodyText. TypeScript would fail with `Property 'bodyText' does not exist on type 'ExtractedElements'`
- **Fix:** Added `bodyText?: string` to `ExtractedElements` interface and populated it in `analyzePage()` from `page.bodyText`
- **Files modified:** `src/modules/analyzer/types.ts`, `src/modules/analyzer/index.ts`
- **Verification:** `npx tsc --noEmit` exits 0
- **Committed in:** `fba7d57` (Task 2 commit)

**2. [Rule 1 - Bug] Fixed Anthropic mock in test to use class constructor pattern**
- **Found during:** Task 1 RED phase test run
- **Issue:** Mock `vi.fn().mockImplementation(() => ...)` returned arrow function which is not constructable. `vertical/detect.ts` imports Anthropic and calls `new Anthropic(...)` at module level, causing `is not a constructor` error
- **Fix:** Changed mock to `class MockAnthropic { messages = { create: vi.fn() } }` pattern matching `vertical-detect.test.ts`
- **Files modified:** `tests/unit/content-generator.test.ts`
- **Verification:** All 12 tests pass
- **Committed in:** `fba7d57` (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (2x Rule 1 — bug/type correctness)
**Impact on plan:** Both fixes necessary for TypeScript correctness and test execution. No scope creep.

## Issues Encountered

None beyond the auto-fixed deviations above.

## User Setup Required

None - no external service configuration required for this plan. The ANTHROPIC_API_KEY environment variable was already required by Phase 3.

## Next Phase Readiness

- Backend fully ready: `callClaudeForContent()` and `POST /api/generate-content` are production-grade
- Phase 8 Plan 02 can build the UI: "Generate Content" button + FAQ/content brief rendering panels
- `generatedContent` field on `FullAnalysisResult` is typed and persisted in Supabase analyses JSONB

---
*Phase: 08-ai-content-generator*
*Completed: 2026-05-31*
