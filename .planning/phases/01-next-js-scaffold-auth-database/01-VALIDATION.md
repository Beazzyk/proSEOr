---
phase: 1
slug: next-js-scaffold-auth-database
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-21
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.4 + Playwright |
| **Config file** | `vitest.config.mts` — Wave 0 installs |
| **Quick run command** | `npx vitest run tests/unit/ --reporter=verbose` |
| **Full suite command** | `npx vitest run && npx playwright test tests/e2e/` |
| **Estimated runtime** | ~30 seconds (unit) / ~60 seconds (full E2E) |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run tests/unit/`
- **After every plan wave:** Run `npx vitest run && npx playwright test tests/e2e/auth.spec.ts`
- **Before `/gsd-verify-work`:** Full suite must be green + `npm run build` passes
- **Max feedback latency:** 30 seconds (unit tasks), 60 seconds (wave gate)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 1-auth-module | TBD | 1 | AUTH-01, AUTH-02, AUTH-03 | — | getSession returns null when unauthenticated | unit | `npx vitest run tests/unit/auth.test.ts` | ❌ W0 | ⬜ pending |
| 1-middleware | TBD | 1 | AUTH-04 | — | Unauthenticated /dashboard/* → redirect /login | E2E | `npx playwright test tests/e2e/protected-routes.spec.ts` | ❌ W0 | ⬜ pending |
| 1-signup-flow | TBD | 2 | AUTH-01 | — | Account created with valid email/password | E2E | `npx playwright test tests/e2e/auth.spec.ts` | ❌ W0 | ⬜ pending |
| 1-signin-flow | TBD | 2 | AUTH-02 | — | Session persists across page refreshes | E2E | `npx playwright test tests/e2e/auth.spec.ts` | ❌ W0 | ⬜ pending |
| 1-signout-flow | TBD | 2 | AUTH-03 | — | Session cleared and redirected to /login | E2E | `npx playwright test tests/e2e/auth.spec.ts` | ❌ W0 | ⬜ pending |
| 1-rls-policies | TBD | 1 | AUTH-04 | — | User cannot access another user's rows | manual | Supabase Studio RLS tester | manual | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.mts` — Vitest configuration with React plugin and jsdom environment
- [ ] `tests/unit/auth.test.ts` — stubs for getSession, requireAuth helpers (AUTH-01–03)
- [ ] `tests/e2e/auth.spec.ts` — E2E stubs for AUTH-01, AUTH-02, AUTH-03
- [ ] `tests/e2e/protected-routes.spec.ts` — E2E stubs for AUTH-04 (redirect behavior)
- [ ] Framework installs: `npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react vite-tsconfig-paths @playwright/test`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| User cannot read another user's rows (RLS) | AUTH-04 (data isolation) | Requires two live Supabase accounts; Vitest cannot test DB-level policies | 1. Create two users. 2. Insert a row as user A. 3. Query as user B — should return empty. Use Supabase Studio RLS tester or a test script with two service clients using different JWTs. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
