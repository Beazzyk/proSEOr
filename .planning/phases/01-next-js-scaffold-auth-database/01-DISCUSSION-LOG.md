# Phase 1: Next.js Scaffold, Auth & Database — Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-21
**Phase:** 01 — Next.js Scaffold, Auth & Database
**Areas discussed:** Post-auth destination

---

## Post-auth destination

| Option | Description | Selected |
|--------|-------------|----------|
| Analysis input page | Land directly on /dashboard/analysis — URL input front and center. Zero friction to core value. | ✓ |
| Dashboard home with history | Land on /dashboard — shows analysis history (empty on first use) with a 'New Analysis' button. | |
| Onboarding step | Show a brief 1-step welcome + CTA before the first analysis. | |

**User's choice:** Analysis input page
**Notes:** Primary persona (non-technical marketer/founder) gets to core value immediately. No intermediate screen.

---

## New Analysis placement

| Option | Description | Selected |
|--------|-------------|----------|
| Prominent button in sidebar/nav | Always visible; one click from anywhere in the app | ✓ |
| Only on the dashboard home page | Must navigate home first | |
| Floating action button | Fixed bottom-right | |

**User's choice:** Prominent button in sidebar/nav
**Notes:** Always accessible from all authenticated pages.

---

## Post-logout destination

| Option | Description | Selected |
|--------|-------------|----------|
| Login page | Clearest affordance | ✓ |
| Marketing homepage (/) | More graceful exit; assumes public homepage exists | |
| Login page with success message | 'You've been logged out' confirmation | |

**User's choice:** Login page
**Notes:** Simple and direct. No marketing homepage needed in Phase 1.

---

## Claude's Discretion

- Auth error handling style (inline vs toast vs banner) — user did not specify; Claude decides
- Auth form layout specifics — standard shadcn patterns
- Database column type details beyond structure outlined

## Deferred Ideas

- Auth page visual branding with product copy — deferred to Phase 4 UI work
- Post-auth onboarding flow — not needed for v1
