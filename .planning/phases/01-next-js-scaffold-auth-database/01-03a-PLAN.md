---
phase: 1
plan: "03a"
title: Supabase Client Library (Three Patterns)
wave: 3
depends_on:
  - plan: "01b"
  - plan: "02"
autonomous: true
files_modified:
  - src/lib/supabase/server.ts
  - src/lib/supabase/client.ts
  - src/lib/supabase/middleware.ts
requirements:
  - AUTH-02
  - AUTH-03
  - AUTH-04
must_haves:
  truths:
    - "src/lib/supabase/server.ts uses await cookies() (Next.js 15 requirement)"
    - "src/lib/supabase/client.ts is synchronous (no await)"
    - "src/lib/supabase/middleware.ts uses getClaims() for route-gating (no network round-trip)"
    - "No file uses @supabase/auth-helpers-nextjs"
    - "npm run build exits 0"
  artifacts:
    - path: "src/lib/supabase/server.ts"
      provides: "Supabase server client for Server Components and Route Handlers"
    - path: "src/lib/supabase/client.ts"
      provides: "Supabase browser client for Client Components"
    - path: "src/lib/supabase/middleware.ts"
      provides: "Supabase middleware client for session refresh + route gating"
---

# Plan 03a: Supabase Client Library (Three Patterns)

## Objective

Implement the three @supabase/ssr client patterns required by the architecture: server client (Route Handlers + Server Components), browser client (Client Components), and middleware client (session refresh + getClaims-based route gating).

---

<threat_model>
## Threat Model (ASVS L1)

| Threat | Control | Mitigation in this plan |
|--------|---------|------------------------|
| Session cookie theft (XSS) | ASVS V3.4 | @supabase/ssr sets httpOnly, SameSite=Lax cookies automatically |
| Sensitive content leakage before redirect | ASVS V4.1 | middleware.ts returns supabaseResponse (not NextResponse.next()) to preserve cookie propagation |
| Service role key in browser client | ASVS V14.2 | client.ts uses NEXT_PUBLIC_ publishable key only; service role key never referenced |
</threat_model>

---

<tasks>

<task id="01-03a-01" type="execute">
<title>Create Supabase server client</title>
<read_first>
- .planning/phases/01-next-js-scaffold-auth-database/01-CONTEXT.md (D-05 — @supabase/ssr, three client patterns)
- .planning/phases/01-next-js-scaffold-auth-database/01-RESEARCH.md (Supabase SSR Clients section)
- .env.local (env var names: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
</read_first>
<action>
Create src/lib/supabase/server.ts:

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from Server Component — cookies can only be set in
            // Route Handlers or Server Actions. Safe to ignore here.
          }
        },
      },
    }
  );
}
```

CRITICAL: `await cookies()` is mandatory in Next.js 15. Omitting the await causes a runtime error.
</action>
<acceptance_criteria>
- src/lib/supabase/server.ts exists
- File contains `await cookies()` (with await)
- File contains `createServerClient` from `@supabase/ssr`
- File exports `async function createClient`
- File uses `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- File does NOT contain `SUPABASE_SERVICE_ROLE_KEY`
</acceptance_criteria>
</task>

<task id="01-03a-02" type="execute">
<title>Create Supabase browser client</title>
<read_first>
- src/lib/supabase/server.ts (just created — note async vs sync distinction)
- .planning/phases/01-next-js-scaffold-auth-database/01-RESEARCH.md (Browser Client section)
</read_first>
<action>
Create src/lib/supabase/client.ts:

```typescript
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
```

Browser client is synchronous (no async/await). Used only in Client Components (`'use client'`). Never import server.ts from a Client Component.
</action>
<acceptance_criteria>
- src/lib/supabase/client.ts exists
- File contains `createBrowserClient` from `@supabase/ssr`
- File exports `function createClient` — synchronous (NO async keyword)
- File does NOT contain `await`
- File does NOT contain `SUPABASE_SERVICE_ROLE_KEY`
</acceptance_criteria>
</task>

<task id="01-03a-03" type="execute">
<title>Create Supabase middleware client (getClaims-based)</title>
<read_first>
- src/lib/supabase/server.ts (contrast: server.ts uses cookies(), middleware uses request.cookies)
- .planning/phases/01-next-js-scaffold-auth-database/01-RESEARCH.md (Middleware Client section — getClaims vs getUser decision, now RESOLVED)
</read_first>
<action>
Create src/lib/supabase/middleware.ts:

```typescript
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getClaims() reads the JWT from the session cookie locally — no network round-trip.
  // This is correct for middleware route-gating (performance-sensitive, called on every request).
  // Use getUser() in route handlers / auth module where server-validation is authoritative.
  const { data } = supabase.auth.getClaims();
  const user = data?.claims ?? null;

  return { supabaseResponse, user };
}
```

Note: `getClaims()` is synchronous (no await). It reads the JWT payload from the session cookie without making a network call. This is the correct choice for middleware where every request incurs this cost.
</action>
<acceptance_criteria>
- src/lib/supabase/middleware.ts exists
- File exports `async function updateSession`
- File contains `supabase.auth.getClaims()` (NOT `supabase.auth.getUser()`)
- File does NOT contain `await supabase.auth.getUser()`
- File returns `{ supabaseResponse, user }`
- `npm run build` exits 0
</acceptance_criteria>
</task>

</tasks>

---

<verification>
1. `grep "await cookies()" src/lib/supabase/server.ts` returns a match
2. `grep "getClaims" src/lib/supabase/middleware.ts` returns a match
3. `grep "getUser" src/lib/supabase/middleware.ts` returns 0 matches
4. `grep "async function createClient" src/lib/supabase/server.ts` returns a match
5. `grep "^export function createClient" src/lib/supabase/client.ts` returns a match (no async)
6. `npm run build` exits 0
</verification>
