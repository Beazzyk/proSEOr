---
plan: 01-03a
title: Supabase Client Library (Three Patterns)
status: complete
completed: 2026-04-21
tasks_total: 3
tasks_complete: 3
---

## What Was Built

Three `@supabase/ssr` client patterns required by the architecture:

- **`src/lib/supabase/server.ts`** — Async server client for Server Components and Route Handlers. Uses `await cookies()` (mandatory in Next.js 15).
- **`src/lib/supabase/client.ts`** — Synchronous browser client for Client Components. Uses `NEXT_PUBLIC_` keys only — service role key never referenced.
- **`src/lib/supabase/middleware.ts`** — Async middleware client using `getClaims()` for route-gating (no network round-trip, reads JWT locally).

## Key Files

- `src/lib/supabase/server.ts` — Server client with `await cookies()` and proper `setAll` error suppression for Server Components
- `src/lib/supabase/client.ts` — Browser client (synchronous, `NEXT_PUBLIC_` env vars only)
- `src/lib/supabase/middleware.ts` — Middleware client with `getClaims()` (not `getUser()`)

## Deviations

- **`getClaims()` is async in `@supabase/ssr ^0.10.2`** — plan showed it as synchronous but it returns a Promise. Fixed with `await`. The plan comment was updated to reflect this.

## Verification

- `grep "await cookies()" src/lib/supabase/server.ts` ✓
- `grep "getClaims" src/lib/supabase/middleware.ts` ✓
- `grep "getUser" src/lib/supabase/middleware.ts` → 0 matches ✓
- `npm run build` exits 0 ✓

## Self-Check: PASSED
