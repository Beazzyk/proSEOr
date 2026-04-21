---
plan: 01-04b
title: App Shell, Analysis Skeleton & E2E Tests
status: complete
completed: 2026-04-21
tasks_total: 5
tasks_complete: 5
---

## What Was Built

- **`src/components/logout-button.tsx`** — Client Component. `aria-label="Sign out"`, wrapped in `TooltipProvider/Tooltip/TooltipTrigger/TooltipContent`. Calls `supabase.auth.signOut()`, redirects to `/login` on success, `toast.error()` on failure.
- **`src/components/sidebar.tsx`** — Server Component (async). 240px wide, 56px logo area, "Analysis" nav, "New Analysis" CTA, user email initial avatar + truncated email + `<LogoutButton />`.
- **`src/app/(dashboard)/layout.tsx`** — Calls `await requireAuth()` (defense-in-depth). Two-column flex: `<Sidebar />` + `<main className="flex-1 overflow-auto bg-background p-8">`.
- **`src/app/(dashboard)/analysis/page.tsx`** — Phase 1 skeleton: "Analyze a Page" heading, disabled URL input (`placeholder="https://example.com"`), disabled "Analyze Page" button with Search icon, helper text.
- **`playwright.config.ts`** — Playwright E2E config with Chromium project, baseURL, webServer config.
- **`tests/e2e/auth.spec.ts`** — AUTH-01 (signup), AUTH-02 (session persistence), AUTH-03 (logout) test cases.
- **`tests/e2e/protected-routes.spec.ts`** — AUTH-04 (unauthenticated redirect). AUTH-04 reverse (authenticated → /dashboard) skipped pending Phase 4 storageState fixture.

## Verification

- `grep "aria-label=\"Sign out\"" src/components/logout-button.tsx` ✓
- `grep "await requireAuth" src/app/(dashboard)/layout.tsx` ✓
- `grep "Analyze a Page" src/app/(dashboard)/analysis/page.tsx` ✓
- `npx vitest run tests/unit/` → 5/5 passed ✓
- `npm run build` exits 0 ✓

## Self-Check: PASSED
