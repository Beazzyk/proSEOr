---
phase: 1
plan: "03b"
title: Auth Module, Middleware & Unit Tests
wave: 3
depends_on:
  - plan: "03a"
autonomous: true
files_modified:
  - src/modules/auth/index.ts
  - middleware.ts
  - tests/unit/auth.test.ts
requirements:
  - AUTH-02
  - AUTH-03
  - AUTH-04
must_haves:
  truths:
    - "src/modules/auth/index.ts exports getSession (returns User | null) and requireAuth (returns User or redirects)"
    - "middleware.ts at project root protects /dashboard/* and redirects authenticated users from /login and /signup"
    - "middleware.ts returns supabaseResponse (not a fresh NextResponse.next()) on the happy path"
    - "Unit tests pass: npx vitest run tests/unit/auth.test.ts exits 0"
    - "npm run build exits 0"
  artifacts:
    - path: "src/modules/auth/index.ts"
      provides: "getSession and requireAuth server helpers"
    - path: "middleware.ts"
      provides: "Route protection for /dashboard/* and auth page redirection"
  key_links:
    - from: "middleware.ts"
      to: "src/lib/supabase/middleware.ts"
      via: "updateSession() import"
    - from: "src/modules/auth/index.ts"
      to: "src/lib/supabase/server.ts"
      via: "createClient() import"
---

# Plan 03b: Auth Module, Middleware & Unit Tests

## Objective

Implement the auth module (getSession + requireAuth) in src/modules/auth/, the Next.js middleware that enforces route protection, and unit tests that verify the auth module logic.

---

<threat_model>
## Threat Model (ASVS L1)

| Threat | Control | Mitigation in this plan |
|--------|---------|------------------------|
| Unauthenticated access to protected routes | ASVS V4.1 | middleware.ts checks every /dashboard/* request before any rendering occurs |
| Content flash before redirect | ASVS V4.1 | Middleware fires at edge — no Server Component renders before the redirect |
| requireAuth bypassed by client-side navigation | ASVS V4.1 | DashboardLayout (Plan 04b) calls requireAuth() server-side as defense-in-depth |
| Session cookie not propagated after login | ASVS V3.1 | Middleware returns supabaseResponse (not new NextResponse) — session cookies preserved |
</threat_model>

---

<tasks>

<task id="01-03b-01" type="execute">
<title>Create auth module (getSession + requireAuth)</title>
<read_first>
- src/lib/supabase/server.ts (createClient — what this module calls)
- .planning/phases/01-next-js-scaffold-auth-database/01-CONTEXT.md (D-05, D-06, D-08)
- .planning/STATE.md (Modular monolith — business logic in src/modules/)
- CLAUDE.md (Auth module: src/modules/auth/)
</read_first>
<action>
Create src/modules/auth/index.ts:

```typescript
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";

/**
 * Returns the authenticated user or null.
 * Calls getUser() — server-validated, authoritative (not a local JWT claim).
 * Use in Server Components and Route Handlers to read session state.
 */
export async function getSession(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

/**
 * Returns the authenticated user or redirects to /login.
 * Use in protected Server Components, layouts, and Route Handlers.
 * Never returns null — callers can treat the return as always-present.
 */
export async function requireAuth(): Promise<User> {
  const user = await getSession();

  if (!user) {
    redirect("/login");
  }

  return user;
}
```
</action>
<acceptance_criteria>
- src/modules/auth/index.ts exists
- File exports `async function getSession` with return type `Promise<User | null>`
- File exports `async function requireAuth` with return type `Promise<User>`
- File imports `createClient` from `@/lib/supabase/server`
- File imports `redirect` from `next/navigation`
- File uses `supabase.auth.getUser()` (authoritative server-validated check)
- File does NOT use `any` type
</acceptance_criteria>
</task>

<task id="01-03b-02" type="execute">
<title>Create Next.js middleware for route protection</title>
<read_first>
- src/lib/supabase/middleware.ts (updateSession function)
- .planning/phases/01-next-js-scaffold-auth-database/01-CONTEXT.md (D-06 — protect /dashboard/*, redirect auth users from /login and /signup)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (Interaction Contracts — Protected Route Redirect section)
</read_first>
<action>
Create middleware.ts at the project root (same level as package.json, NOT in src/):

```typescript
import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);

  const { pathname } = request.nextUrl;

  // Protect /dashboard/* — redirect unauthenticated users to /login
  if (pathname.startsWith("/dashboard") && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Redirect authenticated users away from auth pages to the app
  if ((pathname === "/login" || pathname === "/signup") && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard/analysis";
    return NextResponse.redirect(url);
  }

  // CRITICAL: return supabaseResponse (not NextResponse.next()) to preserve
  // session cookie propagation from updateSession().
  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
```
</action>
<acceptance_criteria>
- middleware.ts exists at project root (NOT inside src/)
- File imports `updateSession` from `@/lib/supabase/middleware`
- File contains `pathname.startsWith("/dashboard")` check
- File contains redirect to `/login` for unauthenticated dashboard access
- File contains redirect to `/dashboard/analysis` for authenticated users on auth pages
- File returns `supabaseResponse` (NOT a standalone `NextResponse.next()`) on the happy path
- File exports `config` with `matcher` array
- `npm run build` exits 0
</acceptance_criteria>
</task>

<task id="01-03b-03" type="execute">
<title>Implement unit tests for auth module</title>
<read_first>
- src/modules/auth/index.ts (the functions being tested)
- tests/unit/auth.test.ts (stubs from Plan 01b — replace them)
- .planning/phases/01-next-js-scaffold-auth-database/01-VALIDATION.md (Per-Task Verification Map)
</read_first>
<action>
Replace tests/unit/auth.test.ts content with real tests:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

import { getSession, requireAuth } from "@/modules/auth";
import { createClient } from "@/lib/supabase/server";

const mockCreateClient = vi.mocked(createClient);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getSession", () => {
  it("returns null when Supabase returns no user", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as any);

    const result = await getSession();
    expect(result).toBeNull();
  });

  it("returns null when Supabase returns an error", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: null },
          error: new Error("auth error"),
        }),
      },
    } as any);

    const result = await getSession();
    expect(result).toBeNull();
  });

  it("returns user object when authenticated", async () => {
    const fakeUser = { id: "user-123", email: "test@example.com" };
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: fakeUser }, error: null }),
      },
    } as any);

    const result = await getSession();
    expect(result).toEqual(fakeUser);
  });
});

describe("requireAuth", () => {
  it("redirects to /login when no user", async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as any);

    await expect(requireAuth()).rejects.toThrow("REDIRECT:/login");
  });

  it("returns user when authenticated", async () => {
    const fakeUser = { id: "user-123", email: "test@example.com" };
    mockCreateClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: fakeUser }, error: null }),
      },
    } as any);

    const result = await requireAuth();
    expect(result).toEqual(fakeUser);
  });
});
```
</action>
<acceptance_criteria>
- tests/unit/auth.test.ts contains `describe("getSession"` block with 3 test cases
- tests/unit/auth.test.ts contains `describe("requireAuth"` block with 2 test cases
- `npx vitest run tests/unit/auth.test.ts` exits 0 (all 5 tests pass)
- `npx vitest run tests/unit/` exits 0
</acceptance_criteria>
</task>

</tasks>

---

<verification>
1. `npx vitest run tests/unit/auth.test.ts` exits 0
2. `grep "supabaseResponse" middleware.ts | grep "return"` returns a match (returns supabaseResponse)
3. `grep "NextResponse.next()" middleware.ts | wc -l` returns 0 (no plain NextResponse.next() return)
4. `ls src/modules/auth/` lists index.ts
5. `grep "redirect" src/modules/auth/index.ts` returns a match
6. `npm run build` exits 0
</verification>
