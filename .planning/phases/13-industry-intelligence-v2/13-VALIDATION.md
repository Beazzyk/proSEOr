---
phase: 13
slug: industry-intelligence-v2
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-02
---

# Phase 13 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.1.4 |
| **Config file** | `vitest.config.mts` (project root) |
| **Quick run command** | `npx vitest run tests/unit/vertical-detect.test.ts tests/unit/vertical-entities.test.ts` |
| **Full suite command** | `npm run test` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run tests/unit/vertical-detect.test.ts tests/unit/vertical-entities.test.ts`
- **After every plan wave:** Run `npm run test:unit`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 13-01-01 | 01 | 1 | VERT-11, VERT-12, VERT-13, VERT-14 | — | Benchmark data is hardcoded constants outside `<untrusted_content>` fence | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ❌ W0 | ⬜ pending |
| 13-01-02 | 01 | 1 | VERT-11 | — | N/A | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ❌ W0 | ⬜ pending |
| 13-01-03 | 01 | 1 | VERT-12 | — | N/A | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ❌ W0 | ⬜ pending |
| 13-01-04 | 01 | 1 | VERT-13 | — | N/A | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ❌ W0 | ⬜ pending |
| 13-01-05 | 01 | 1 | VERT-14 | — | N/A | unit | `npx vitest run tests/unit/vertical-detect.test.ts` | ❌ W0 | ⬜ pending |
| 13-01-06 | 01 | 1 | VERT-11, VERT-12, VERT-13, VERT-14 | — | N/A | unit | `npx vitest run tests/unit/vertical-entities.test.ts` | ❌ W0 | ⬜ pending |
| 13-01-07 | 01 | 1 | VERT-11, VERT-12, VERT-13, VERT-14 | — | Benchmark data placed outside untrusted fence | unit | `npx vitest run tests/unit/action-plan.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/unit/vertical-detect.test.ts` — add describe blocks for `healthcare`, `legal_service`, `restaurant`, `saas` (Tier 1 schema, Tier 2 URL slug, Tier 4 keyword heuristics per industry) + regression tests for `restaurant`/`legal_service` NOT mapping to `local_service` + `loadPlaybook` smoke tests + `LocalServicePlaybook.subtypes` regression (no `'restaurant'` or `'legal'`)
- [ ] `tests/unit/vertical-entities.test.ts` — add describe blocks for `healthcare`, `legal_service`, `restaurant` entity extraction + SaaS no-city/no-district regression test
- [ ] `tests/unit/action-plan.test.ts` — add test asserting `buildActionPlanPrompt()` includes benchmark lines (typical word count, FAQ count, H2 count) when `industryResult.industry` maps to a playbook with `benchmarks`

*(No new test files needed — all additions extend the two existing vertical test files and the action-plan test file.)*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Haiku fallback correctly returns `healthcare` / `legal_service` / `restaurant` / `saas` for pages without schema or URL signal | VERT-11–14 | Requires live Haiku API call; unit tests mock the client | Submit a real URL for each new industry through the UI and verify the detected industry badge |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
