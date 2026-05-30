---
phase: 07-competitor-context
plan: 07-01
subsystem: integrations/serp
tags: [serp, dataforseo, settings, migration, rls]
dependency_graph:
  requires: []
  provides:
    - user_serp_settings table with RLS
    - GET /api/integrations/serp/settings
    - POST /api/integrations/serp/settings
    - SerpSettingsPanel component
    - Settings page with SERP credentials form
  affects:
    - src/app/dashboard/settings/page.tsx
tech_stack:
  added: []
  patterns:
    - Supabase RLS with 4 CRUD policies (matches google_integrations pattern)
    - Zod body schema validation on POST route
    - getSession() auth guard on both GET and POST
    - upsert with onConflict: user_id for idempotent credential storage
key_files:
  created:
    - supabase/migrations/20260530000001_serp_settings.sql
    - src/app/api/integrations/serp/settings/route.ts
    - src/components/serp-settings-panel.tsx
  modified:
    - src/app/dashboard/settings/page.tsx
decisions:
  - DataForSEO API key stored as plain TEXT in Supabase — RLS ensures users can only read their own row; future iteration may mask key in GET response
  - SerpSettingsPanel uses password input for API key to prevent shoulder surfing
  - GET returns null defaults when no row exists — avoids 404 vs 200 ambiguity in client
metrics:
  duration: "~15 minutes"
  completed: "2026-05-30"
  tasks_completed: 3
  files_changed: 4
---

# Phase 7 Plan 01: SERP Settings — DB Migration, API Route, and Settings UI Summary

**One-liner:** Supabase user_serp_settings table with RLS plus GET/POST credentials route and DataForSEO settings panel wired into the settings page.

## What Was Built

Three deliverables enabling users to configure DataForSEO credentials for competitor discovery:

1. **Migration** (`supabase/migrations/20260530000001_serp_settings.sql`) — `user_serp_settings` table with `dataforseo_login` and `dataforseo_key` TEXT columns, RLS enabled, 4 CRUD policies (`auth.uid() = user_id`). Pattern replicates `20260422000001_google_integrations.sql` exactly.

2. **API route** (`src/app/api/integrations/serp/settings/route.ts`) — GET returns `{dataforseo_login, dataforseo_key}` (null defaults when no row); POST validates with Zod `BodySchema` then upserts with `onConflict: 'user_id'`. Both handlers guard with `getSession()` → 401 if unauthenticated.

3. **Settings panel + page** — `SerpSettingsPanel` client component with text input for login and password input for API key. Settings page extended with serpSettings query and `<SerpSettingsPanel>` rendered after `<GoogleSettingsPanel>`.

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| Task 1 | 4b8a0b6 | feat(07-01): create user_serp_settings migration |
| Task 2 | — | Human action: supabase db push |
| Task 3 | 0684364 | feat(07-01): add SERP settings API route, panel component, and settings page integration |

## Deviations from Plan

None — plan executed exactly as written.

## Threat Surface Scan

All threat mitigations from the plan's STRIDE register are implemented:

| Threat ID | Mitigation applied |
|-----------|-------------------|
| T-07-01 | dataforseo_key stored in Supabase with RLS; GET returns key for form pre-fill over authenticated HTTPS only |
| T-07-02 | getSession() guard on POST route returns 401 for unauthenticated requests |
| T-07-03 | All 4 RLS policies use `auth.uid() = user_id`; service role key is server-only |
| T-07-04 | Credentials only accessed server-side in route.ts; no NEXT_PUBLIC_ exposure |

## Known Stubs

None — all data flows are wired. SerpSettingsPanel initializes from server-fetched `serpSettings` row (null when not configured), and saves to the API route.

## Self-Check: PASSED

- `src/app/api/integrations/serp/settings/route.ts` — exists
- `src/components/serp-settings-panel.tsx` — exists
- `src/app/dashboard/settings/page.tsx` — modified (SerpSettingsPanel imported and rendered)
- `supabase/migrations/20260530000001_serp_settings.sql` — exists (committed in Task 1, 4b8a0b6)
- Commit 4b8a0b6 — confirmed in git log
- Commit 0684364 — confirmed in git log
- `npx tsc --noEmit` — 0 errors
