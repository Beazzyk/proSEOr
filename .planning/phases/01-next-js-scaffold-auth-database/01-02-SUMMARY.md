---
phase: 1
plan: "02"
title: "Database Schema & RLS"
status: "partially-complete"
completed_date: "2026-04-21"
duration_minutes: 12
tasks_completed: 2
tasks_pending_human: 1
files_created:
  - supabase/config.toml
  - supabase/migrations/20260421000000_initial_schema.sql
files_modified:
  - package.json
  - package-lock.json
key_decisions:
  - "Full 6-phase schema deployed upfront to avoid migration debt"
  - "RLS enabled on all 4 tables with 4 CRUD policies each before any INSERT"
  - "@supabase/ssr used (not deprecated auth-helpers-nextjs)"
  - "Schema push is a manual human action — requires Supabase project credentials"
requirements:
  - AUTH-01
  - AUTH-02
  - AUTH-03
  - AUTH-04
tech_stack_added:
  - "@supabase/supabase-js ^2.104.0"
  - "@supabase/ssr ^0.10.2"
  - "supabase CLI ^2.93.0 (devDependency)"
---

# Phase 1 Plan 02: Database Schema & RLS Summary

## One-liner

Full 6-phase Supabase PostgreSQL schema (4 tables, 16 RLS policies, auto-profile trigger) created and Supabase client packages installed; schema push awaits human action to supply project credentials.

---

## Tasks Completed

| Task | Description | Commit | Status |
|------|-------------|--------|--------|
| 01-02-01 | Initialize Supabase CLI + create migration file | a9c246e | Done |
| 01-02-02 | Apply schema to Supabase | — | Pending human action |
| 01-02-03 | Install @supabase/supabase-js and @supabase/ssr | 95cfaaa | Done |

---

## What Was Automated

### Task 01-02-01: Supabase Init + Migration File

- `npm install -D supabase` — installed Supabase CLI as devDependency
- `npx supabase init` — created `supabase/config.toml`
- Created `supabase/migrations/20260421000000_initial_schema.sql` with exact schema from CONTEXT.md D-07:
  - `profiles` table (extends auth.users)
  - `analyses` table (result stored as JSONB per D-09)
  - `usage_tracking` table (UNIQUE(user_id, month) composite constraint)
  - `subscriptions` table (Stripe state, tier + status fields)
  - RLS enabled on all 4 tables — **immediately followed** by all 4 CRUD policies (SELECT/INSERT/UPDATE/DELETE) in the same migration
  - `handle_new_user()` trigger function with SECURITY DEFINER
  - `on_auth_user_created` trigger on auth.users

Verification passed:
- `grep -c "ENABLE ROW LEVEL SECURITY"` returns **4**
- `grep -c "CREATE POLICY"` returns **16**
- All 4 tables, trigger, JSONB column, and UNIQUE constraint confirmed present

### Task 01-02-03: Supabase Client Packages

- `npm install @supabase/supabase-js @supabase/ssr` — both installed in `dependencies`
- `@supabase/auth-helpers-nextjs` NOT installed (confirmed 0 matches in package.json)
- `npm run build` exits 0 — no build regressions

---

## Pending Human Action: Schema Push (Task 01-02-02)

The `.env.local` file exists but `NEXT_PUBLIC_SUPABASE_URL` is empty. The schema push requires a live Supabase project connection.

### Steps to complete schema push:

1. **Create a Supabase project** at https://supabase.com/dashboard if you haven't already

2. **Fill in `.env.local`** with your project credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

3. **Option A — CLI push (recommended):**
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```
   Replace `YOUR_PROJECT_REF` with the ID from your dashboard URL:
   `https://supabase.com/dashboard/project/YOUR_PROJECT_REF`

4. **Option B — SQL Editor (fallback):**
   - Open Supabase dashboard → SQL Editor
   - Paste the full contents of `supabase/migrations/20260421000000_initial_schema.sql`
   - Click Run

5. **Verify the schema applied:**
   In Supabase SQL Editor:
   ```sql
   SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public'
   ORDER BY table_name;
   ```
   Expected: 4 rows — `analyses`, `profiles`, `subscriptions`, `usage_tracking`

   ```sql
   SELECT tablename, rowsecurity FROM pg_tables
   WHERE schemaname = 'public';
   ```
   Expected: `rowsecurity = true` for all 4 tables.

   Also check: Supabase Dashboard → Database → Triggers → confirm `on_auth_user_created` is listed.

---

## Deviations from Plan

### Human Action Gate: Schema push blocked by missing credentials

- **Found during:** Task 01-02-02
- **Issue:** `.env.local` has `NEXT_PUBLIC_SUPABASE_URL=` (empty) — no live Supabase project credentials available for automated schema push
- **Action:** Per checkpoint guidance, created migration file and installed packages. Documented exact manual push steps above.
- **Impact:** Plan 01-02 is functionally complete for all automatable work. Schema push is a one-time manual step documented above.

---

## Known Stubs

None — this plan creates infrastructure (SQL migration + npm packages), not UI components.

---

## Threat Surface Scan

No new network endpoints or auth paths introduced by this plan. The migration file is developer-authored SQL with no dynamic SQL — no injection surface. Service role key referenced only in `.env.local` (server-side environment variable, not committed). No threat flags.

---

## Self-Check

Checking created files exist:
- `supabase/config.toml` — created by `supabase init`
- `supabase/migrations/20260421000000_initial_schema.sql` — created manually
- `@supabase/supabase-js` in package.json dependencies — confirmed
- `@supabase/ssr` in package.json dependencies — confirmed

Commits:
- `a9c246e` — Task 01-02-01 (supabase init + migration)
- `95cfaaa` — Task 01-02-03 (client packages)

## Self-Check: PASSED
