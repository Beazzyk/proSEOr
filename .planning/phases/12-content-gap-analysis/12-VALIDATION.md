---
phase: 12
slug: content-gap-analysis
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-02
---

# Phase 12 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.4 |
| **Config file** | `vitest.config.mts` |
| **Quick run command** | `npx vitest run tests/unit/content-gap.test.ts` |
| **Full suite command** | `npx vitest run tests/unit/` |
| **Estimated runtime** | ~15 seconds (unit only) |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run tests/unit/content-gap.test.ts`
- **After every plan wave:** Run `npx vitest run tests/unit/`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 12-01-01 | 01 | 1 | GAP-01, GAP-02 | T-12-01 | `ContentGapAnalysisSchema` rejects 9+ topics; `buildGapPrompt()` wraps all body text in `<untrusted_content>` XML fence | unit | `npx vitest run tests/unit/content-gap.test.ts` | ❌ W0 | ⬜ pending |
| 12-01-02 | 01 | 1 | GAP-01 | T-12-02 | `bodySnippet` stored only via `sanitizeText()` + `trunc()`; non-fatal on missing snippets | unit | `npx vitest run tests/unit/` | ✅ exists | ⬜ pending |
| 12-02-01 | 02 | 2 | GAP-02, GAP-03 | — | ContentGapPanel renders ImpactBadge with correct colors (rose/amber/sky) | manual | visual inspection | N/A | ⬜ pending |
| 12-02-02 | 02 | 2 | GAP-03 | — | ContentGapPanel renders below WhyCompetitorsPanel in results page | manual | visual inspection | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/unit/content-gap.test.ts` — stubs for GAP-01 schema validation, GAP-01 prompt builder (XML fencing), GAP-01 AI call error paths (TIMEOUT, NO_TOOL_USE, VALIDATION_ERROR), GAP-02 competitorCount/impact field validation

*Template: `tests/unit/comparison-insight.test.ts` is the direct structural template (vi.mock before imports, fixture-based, describe/it structure).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| ContentGapPanel renders below WhyCompetitorsPanel | GAP-03 | DOM ordering requires browser inspection | Load an analysis result page with competitor data; verify ContentGapPanel appears after WhyCompetitorsPanel in document flow |
| ImpactBadge colors: High=rose, Medium=amber, Low=sky | GAP-02 | Color rendering not testable in unit tests | Inspect badge colors in browser for each impact level |
| Empty state when no topics found | GAP-01 | UX completeness | Trigger analysis where contentGapAnalysis.topics is empty; verify graceful empty state renders |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
