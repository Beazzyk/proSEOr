# Phase 1: Next.js Scaffold, Auth & Database — Context

**Gathered:** 2026-04-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver a deployable Next.js 15 project skeleton with Supabase email/password authentication, full database schema (for all phases), RLS policies on all user-owned tables, and protected routing via middleware. Users can sign up, sign in, sign out, and be correctly routed. This phase establishes the foundation every subsequent phase builds on — no AI, scraping, or billing yet.

</domain>

<decisions>
## Implementation Decisions

### Routing & Navigation
- **D-01:** After signup or login, user lands directly on `/dashboard/analysis` — the URL input page. Zero friction to core value. No intermediate dashboard home or onboarding screen.
- **D-02:** "New Analysis" lives as a prominent, always-visible button in the sidebar/nav — accessible from every authenticated page in one click.
- **D-03:** After logout, user lands on the login page (`/login`). No public marketing homepage needed in Phase 1.

### Authentication
- **D-04:** Email/password auth only. No email verification, password reset, or OAuth in v1. Users sign up and immediately get full access.
- **D-05:** Use `@supabase/ssr` (not the deprecated `@supabase/auth-helpers-nextjs`). Three client patterns required: server client (Route Handlers + Server Components), browser client (Client Components), middleware (session refresh on every request).
- **D-06:** Middleware at `middleware.ts` protects all `/dashboard/*` routes — unauthenticated requests redirect to `/login`.

### Database Schema
- **D-07:** Phase 1 creates the FULL database schema for all 6 phases upfront. This avoids migration debt as subsequent phases execute. Tables to create:
  - `profiles` — extends Supabase `auth.users` (user metadata)
  - `analyses` — analysis results per user (populated in Phase 3)
  - `usage_tracking` — monthly analysis count per user (populated in Phase 5)
  - `subscriptions` — Stripe subscription state per user (populated in Phase 5)
- **D-08:** RLS enabled on all user-owned tables from Phase 1. Policy: `auth.uid() = user_id` on all tables. `SUPABASE_SERVICE_ROLE_KEY` is server-only — never in a `NEXT_PUBLIC_` env var.
- **D-09:** `analyses.result` stored as `JSONB` — flexible schema for AI output that evolves across phases.

### Stack & Config
- **D-10:** Next.js 15 App Router only. No Pages Router. `cookies()`, `headers()`, `params` all awaited (Next.js 15 async breaking change).
- **D-11:** TypeScript 5.x strict mode throughout. No `any`, no unsafe type assertions.
- **D-12:** Tailwind CSS 4.x + shadcn/ui. shadcn components are installed into project (not a runtime dep).
- **D-13:** `export const runtime = 'nodejs'` on API routes that use Cheerio (later phases) — NOT edge runtime.
- **D-14:** Vercel deployment from day one. Environment variables configured for development + preview + production.

### Claude's Discretion
- Auth form layout specifics (exact field order, spacing, label positions) — standard shadcn form patterns are fine
- Auth error handling approach (inline vs toast vs banner) — not discussed; Claude decides based on shadcn conventions
- Exact Supabase database column types beyond the structure defined above
- Loading states on auth form submission

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Context
- `.planning/PROJECT.md` — Vision, core value, primary user persona, key decisions
- `.planning/REQUIREMENTS.md` — v1 requirements; AUTH-01–04 are this phase's scope
- `.planning/ROADMAP.md` — Phase 1 goal and success criteria

### Research
- `.planning/research/STACK.md` — Full stack decisions with code patterns: Supabase `@supabase/ssr` setup, three client patterns, RLS policy SQL, Next.js 15 async breaking changes
- `.planning/research/ARCHITECTURE.md` — Module structure, folder layout, component diagram, DB schema
- `.planning/research/PITFALLS.md` — Pitfall 4: Supabase RLS defaults (disabled by default on new tables), service role key exposure

### Rules
- `project-rules.md` — Single source of truth for architecture, security, and coding standards

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None yet — this is the greenfield Phase 1 scaffold. All code is new.

### Established Patterns
- None yet — patterns established in this phase become the baseline for all subsequent phases.

### Integration Points
- This phase creates: `src/modules/auth/`, `src/app/(auth)/`, `src/app/(dashboard)/`, `middleware.ts`, Supabase schema
- Phase 2 builds on: DB schema (analyses table), auth session (requireAuth helper)
- Phase 3 builds on: auth session, DB schema (analyses + usage_tracking tables)
- Phase 5 builds on: DB schema (subscriptions + usage_tracking tables)

</code_context>

<specifics>
## Specific Ideas

- No marketing homepage needed for Phase 1 — the app starts at `/login` for unauthenticated users
- The analysis input page (`/dashboard/analysis`) is the primary screen; it should feel like home
- shadcn/ui components are the baseline — no custom design system in Phase 1

</specifics>

<deferred>
## Deferred Ideas

- Auth page visual branding (split-panel with product copy) — not discussed, deferring style decisions to Phase 4 UI work
- Post-auth onboarding flow — not needed for v1; direct to analysis page instead
- Email verification — deferred to v2 (noted in REQUIREMENTS.md Out of Scope)
- Password reset — deferred to v2
- OAuth / social login — deferred to v2

</deferred>

---

*Phase: 01-next-js-scaffold-auth-database*
*Context gathered: 2026-04-21*
