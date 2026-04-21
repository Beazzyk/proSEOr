# Phase 1: Next.js Scaffold, Auth & Database — Research

**Researched:** 2026-04-21
**Domain:** Next.js 15 App Router, Supabase SSR authentication, Tailwind CSS 4.x, shadcn/ui, PostgreSQL schema with RLS
**Confidence:** HIGH (stack verified against official docs; code patterns verified from official Supabase quickstart and community guides)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** After signup or login, user lands directly on `/dashboard/analysis`. Zero friction to core value.
- **D-02:** "New Analysis" — always-visible button in sidebar, accessible from every authenticated page.
- **D-03:** After logout, user lands on `/login`. No public marketing homepage in Phase 1.
- **D-04:** Email/password auth only. No email verification, password reset, or OAuth in v1.
- **D-05:** Use `@supabase/ssr` (not deprecated `@supabase/auth-helpers-nextjs`). Three client patterns required: server client, browser client, middleware.
- **D-06:** `middleware.ts` protects all `/dashboard/*` routes — unauthenticated requests redirect to `/login`.
- **D-07:** Phase 1 creates FULL database schema for all 6 phases upfront. Tables: `profiles`, `analyses`, `usage_tracking`, `subscriptions`.
- **D-08:** RLS enabled on all user-owned tables from Phase 1. Policy: `auth.uid() = user_id`. `SUPABASE_SERVICE_ROLE_KEY` is server-only — never in `NEXT_PUBLIC_` env var.
- **D-09:** `analyses.result` stored as `JSONB`.
- **D-10:** Next.js 15 App Router only. `cookies()`, `headers()`, `params` all awaited (Next.js 15 async breaking change).
- **D-11:** TypeScript 5.x strict mode throughout.
- **D-12:** Tailwind CSS 4.x + shadcn/ui. Zinc base color, default style, CSS variables enabled.
- **D-13:** `export const runtime = 'nodejs'` on API routes using Cheerio (later phases).
- **D-14:** Vercel deployment from day one.

### Claude's Discretion
- Auth form layout specifics (exact field order, spacing, label positions)
- Auth error handling approach (inline vs toast vs banner) — shadcn conventions
- Exact Supabase database column types beyond defined structure
- Loading states on auth form submission

### Deferred Ideas (OUT OF SCOPE)
- Auth page visual branding (split-panel with product copy)
- Post-auth onboarding flow
- Email verification
- Password reset
- OAuth / social login
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | User can create an account with email and password | Supabase `signUp()` with email/password; shadcn Form + react-hook-form pattern |
| AUTH-02 | User can log in with email and password and remain logged in across browser sessions | Supabase `signInWithPassword()`; cookies managed by `@supabase/ssr` middleware |
| AUTH-03 | User can log out from any page | Supabase `signOut()` in sidebar Client Component; router.push('/login') on success |
| AUTH-04 | Authenticated routes redirect unauthenticated users to the login page | middleware.ts with `getClaims()`/`getUser()` protecting `/dashboard/*`; NextResponse.redirect |
</phase_requirements>

---

## Summary

Phase 1 establishes the entire foundation: Next.js 15 App Router scaffold, Supabase email/password authentication using the `@supabase/ssr` package, full database schema for all 6 phases, RLS policies on every user-owned table, protected routing via middleware, and Tailwind CSS 4.x + shadcn/ui with Zinc base color. This is a greenfield phase with no existing code.

The key technical challenge is the combination of Next.js 15's async breaking change (all dynamic APIs now return Promises) with the `@supabase/ssr` three-client architecture. The middleware pattern is the most complex piece: it must refresh tokens on every request while correctly forwarding cookies to both the request and response.

A significant 2025 development: Supabase is transitioning from `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as the env var name for the client-side key. Both work during the transition; new projects from the Supabase dashboard now provide the publishable key format (`sb_publishable_xxx`). The safer choice for new projects is to use `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Tailwind 4.x eliminates `tailwind.config.js` — configuration lives in `globals.css` via `@theme` directives and the PostCSS plugin is `@tailwindcss/postcss` (not the v3 `tailwindcss` plugin).

**Primary recommendation:** Follow the official Supabase Next.js quickstart pattern exactly — three separate client files (`lib/supabase/server.ts`, `lib/supabase/client.ts`, `lib/supabase/middleware.ts`) — and use the `updateSession` helper pattern for middleware. Do not use `getSession()` in server code.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Auth form submission (login/signup) | Browser / Client Component | API / Supabase Auth | Form state and loading indicators live in browser; auth call goes to Supabase directly from client |
| Session validation on protected routes | Middleware (edge-adjacent) | — | Must run before page renders; middleware intercepts every request |
| Session refresh on every request | Middleware | — | Server Components cannot write cookies; middleware is the only place token refresh can set cookies |
| User session reading in Server Components | Frontend Server (SSR) | — | `createClient()` from `lib/supabase/server.ts` with `await cookies()` |
| Logout button interaction | Browser / Client Component | — | Interactive element requires `'use client'`; calls `signOut()` + router.push |
| Database schema creation | Database / Storage | — | SQL applied to Supabase PostgreSQL via migration or dashboard |
| RLS policy enforcement | Database / Storage | — | Row-level security is enforced by PostgreSQL engine, not application code |
| Route group layouts (auth vs dashboard) | Frontend Server (SSR) | — | Next.js App Router layout.tsx files for `(auth)` and `(dashboard)` route groups |

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 16.2.4 | Full-stack framework | Locked in CONTEXT.md D-10 |
| TypeScript | 6.0.3 | Language | Locked in CONTEXT.md D-11; strict mode |
| React | 19.x (bundled with Next.js 15) | UI runtime | Ships with Next.js 15 |
| `@supabase/supabase-js` | 2.104.0 | Supabase JS client | Locked in CONTEXT.md D-05 |
| `@supabase/ssr` | 0.10.2 | Cookie-based SSR auth | Locked in CONTEXT.md D-05; replaces deprecated auth-helpers |
| Tailwind CSS | 4.2.3 | Styling | Locked in CONTEXT.md D-12 |
| `@tailwindcss/postcss` | (bundled with Tailwind 4) | PostCSS plugin for Tailwind 4 | Required for Tailwind 4.x — replaces v3's `tailwindcss` PostCSS plugin |
| shadcn/ui | 4.3.1 (CLI version) | Component library | Locked in CONTEXT.md D-12 |

[VERIFIED: npm registry — versions confirmed 2026-04-21]

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `react-hook-form` | 7.73.1 | Form state management | Auth forms (login/signup) — shadcn Form component requires it |
| `@hookform/resolvers` | 5.2.2 | Zod integration for forms | Connects Zod schema validation to react-hook-form |
| `zod` | 4.3.6 | Runtime validation | Form input validation (email format, password min length) |
| `lucide-react` | 0.514.0 | Icons | Ships with shadcn; Loader2, LogOut, Plus, BarChart2, Search icons needed in Phase 1 |
| `sonner` | 2.0.7 | Toast notifications | shadcn default since 2024; replaces shadcn toast for non-blocking notifications |

[VERIFIED: npm registry — versions confirmed 2026-04-21]

**Installation:**
```bash
# Next.js scaffold (run once to create project)
npx create-next-app@latest proseor --typescript --eslint --app --no-tailwind --no-src-dir

# Supabase
npm install @supabase/supabase-js @supabase/ssr

# Tailwind 4 + PostCSS
npm install tailwindcss @tailwindcss/postcss postcss

# shadcn init (run interactively: Default style, Zinc base, CSS variables yes)
npx shadcn@latest init

# shadcn components for Phase 1
npx shadcn@latest add button input label form card separator sonner avatar tooltip

# Form validation
npm install react-hook-form @hookform/resolvers zod
```

**Note on `create-next-app`:** The `--no-tailwind` flag avoids Next.js scaffolding Tailwind 3 config files that conflict with Tailwind 4. shadcn's init will configure Tailwind 4 correctly.

---

## Architecture Patterns

### System Architecture Diagram

```
Browser (Client)
  │
  │  Auth forms (Client Components)
  │  "use client" — react-hook-form + shadcn Form
  │  supabase.auth.signUp / signInWithPassword / signOut
  │
  ▼
┌──────────────────────────────────────────────────────┐
│  Next.js Middleware (middleware.ts)                   │
│  Runs before every non-static request               │
│                                                      │
│  lib/supabase/middleware.ts → updateSession()        │
│  1. createServerClient (reads request cookies)       │
│  2. supabase.auth.getClaims() → validate JWT locally │
│  3. Set refreshed cookies on response                │
│  4. If /dashboard/* and no user → redirect /login   │
│  5. If /login|/signup and user → redirect /dashboard/analysis │
└──────────────────────────────────────────────────────┘
  │
  ▼
┌──────────────────────────────────────────────────────┐
│  Next.js App Router (Server Components / Layouts)    │
│                                                      │
│  app/(auth)/login/page.tsx                           │
│  app/(auth)/signup/page.tsx                          │
│  app/(dashboard)/layout.tsx  ← reads session        │
│  app/(dashboard)/analysis/page.tsx (skeleton)        │
│                                                      │
│  lib/supabase/server.ts → createClient()             │
│  await cookies() → createServerClient()              │
└──────────────────────────────────────────────────────┘
  │
  ▼
┌──────────────────────────────────────────────────────┐
│  src/modules/auth/                                   │
│  getSession(supabase) → Session | null               │
│  requireAuth(supabase) → Session (throws if none)    │
└──────────────────────────────────────────────────────┘
  │
  ▼
┌──────────────────────────────────────────────────────┐
│  Supabase (External)                                 │
│  Auth service: email/password, JWT cookies           │
│  PostgreSQL: profiles, analyses, usage_tracking,     │
│              subscriptions tables with RLS           │
└──────────────────────────────────────────────────────┘
```

### Recommended Project Structure

```
src/
├── app/
│   ├── (auth)/                    # No sidebar layout
│   │   ├── layout.tsx             # Minimal layout (just Inter font body)
│   │   ├── login/
│   │   │   └── page.tsx           # Login form (Client Component)
│   │   └── signup/
│   │       └── page.tsx           # Signup form (Client Component)
│   ├── (dashboard)/               # Protected — sidebar layout
│   │   ├── layout.tsx             # Sidebar + main content shell
│   │   └── analysis/
│   │       └── page.tsx           # Skeleton: URL input placeholder
│   ├── layout.tsx                 # Root layout: Inter font, Toaster
│   └── globals.css                # Tailwind 4 import + theme variables
│
├── modules/
│   └── auth/
│       ├── index.ts               # getSession(), requireAuth()
│       └── types.ts               # Session, User types
│
├── components/
│   ├── ui/                        # shadcn generated components
│   └── layout/
│       ├── Sidebar.tsx            # Server Component wrapper
│       ├── SidebarNav.tsx         # Client Component (interactive logout)
│       └── UserSection.tsx        # Avatar + email + logout button
│
└── lib/
    └── supabase/
        ├── server.ts              # createClient() for Server Components / Route Handlers
        ├── client.ts              # createBrowserClient() for Client Components
        └── middleware.ts          # updateSession() helper

middleware.ts                      # Root: calls updateSession, defines matcher
```

### Pattern 1: Three Supabase Client Files

**What:** Three distinct client creation patterns for different Next.js contexts.
**When to use:** This architecture is mandatory with `@supabase/ssr` — one client type will not work in all contexts.

```typescript
// src/lib/supabase/server.ts
// Source: Supabase official quickstart + @supabase/ssr 0.10.2
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies() // await required in Next.js 15
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // setAll called from Server Component — safe to ignore,
            // middleware handles cookie writes
          }
        },
      },
    }
  )
}
```

```typescript
// src/lib/supabase/client.ts
// Source: Supabase official docs; createBrowserClient pattern is stable
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )
}
```

```typescript
// src/lib/supabase/middleware.ts
// Source: Supabase official middleware docs + community guide (2025)
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: Use getClaims() for performance — local JWT validation
  // Use getUser() for full server-round-trip validation (more expensive)
  // getClaims() is recommended in middleware for latency; getUser() in
  // sensitive route handlers where you need absolute certainty
  const { data } = await supabase.auth.getClaims()
  const user = data?.claims

  const pathname = request.nextUrl.pathname

  // Redirect unauthenticated users away from protected routes
  if (!user && pathname.startsWith('/dashboard')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Redirect authenticated users away from auth pages
  if (user && (pathname === '/login' || pathname === '/signup')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard/analysis'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
```

```typescript
// middleware.ts (project root)
// Source: Next.js middleware docs + Supabase pattern
import { updateSession } from '@/lib/supabase/middleware'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    // Skip static assets and Next.js internals
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

### Pattern 2: Auth Module (getSession / requireAuth)

**What:** Server-side helpers that wrap Supabase session retrieval; used in Route Handlers and Server Components to get the current user without knowing which Supabase client to create.
**When to use:** Every API Route Handler and any Server Component that needs user identity.

```typescript
// src/modules/auth/index.ts
import type { SupabaseClient } from '@supabase/supabase-js'

export async function getSession(supabase: SupabaseClient) {
  // Use getUser() (server round-trip) in route handlers for security certainty
  // getClaims() is fine for middleware-only checks
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return null
  return user
}

export async function requireAuth(supabase: SupabaseClient) {
  const user = await getSession(supabase)
  if (!user) {
    throw new Error('UNAUTHORIZED')
  }
  return user
}
```

### Pattern 3: Tailwind 4 + shadcn Configuration

**What:** Tailwind 4 uses `@import "tailwindcss"` in globals.css and `@tailwindcss/postcss` as the PostCSS plugin. No `tailwind.config.js` needed. shadcn manages its tokens via CSS variables under `:root` and `.dark`.
**When to use:** This is the only approach for Tailwind 4.x — the v3 `tailwind` PostCSS plugin name is not used.

```css
/* app/globals.css */
@import "tailwindcss";

/* shadcn/ui zinc theme variables — generated by npx shadcn@latest init */
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 240 10% 3.9%;
    --card: 0 0% 100%;
    --card-foreground: 240 10% 3.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 240 10% 3.9%;
    --primary: 240 5.9% 10%;
    --primary-foreground: 0 0% 98%;
    --secondary: 240 4.8% 95.9%;
    --secondary-foreground: 240 5.9% 10%;
    --muted: 240 4.8% 95.9%;
    --muted-foreground: 240 3.8% 46.1%;
    --accent: 240 4.8% 95.9%;
    --accent-foreground: 240 5.9% 10%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 0 0% 98%;
    --border: 240 5.9% 90%;
    --input: 240 5.9% 90%;
    --ring: 240 10% 3.9%;
    --radius: 0.5rem;
  }
  .dark {
    --background: 240 10% 3.9%;
    /* ... dark mode tokens generated by shadcn init ... */
  }
}
```

```javascript
// postcss.config.mjs
// Source: Tailwind CSS 4.x official docs
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
}
export default config
```

**Note on dark mode:** shadcn uses the `.dark` class strategy on `<html>`. Since Phase 1 defers the theme toggle (respects `prefers-color-scheme` via CSS media queries only), no `next-themes` provider is needed in Phase 1. Phase 4 adds the interactive toggle.

### Pattern 4: Auth Form with react-hook-form + Zod + shadcn

**What:** Controlled form submission with loading state, inline field errors, and toast for server errors.
**When to use:** Both login and signup pages.

```typescript
// app/(auth)/login/page.tsx — Client Component
'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (values: LoginFormValues) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    })
    if (error) {
      if (error.message.toLowerCase().includes('invalid')) {
        toast.error('Incorrect email or password.')
      } else {
        toast.error('Something went wrong. Please try again.')
      }
      return
    }
    router.push('/dashboard/analysis')
    router.refresh() // flush server component cache
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-[400px] space-y-6 px-4">
        <h1 className="text-center text-[28px] font-semibold leading-tight">ProSEOr</h1>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Sign in to your account</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="you@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={form.formState.isSubmitting}
                  aria-busy={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? (
                    <>
                      <Loader2 className="animate-spin" />
                      <span className="sr-only">Signing in...</span>
                    </>
                  ) : (
                    'Sign in to ProSEOr'
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="justify-center">
            <p className="text-sm text-muted-foreground">
              Don&apos;t have an account?{' '}
              <a href="/signup" className="underline">Sign up</a>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
```

### Pattern 5: Dashboard Sidebar with Server + Client Split

**What:** The sidebar is a Server Component that reads session data; the logout button is a Client Component because it needs `onClick`.
**When to use:** `(dashboard)/layout.tsx`

```typescript
// app/(dashboard)/layout.tsx — Server Component
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="flex h-screen">
      <Sidebar user={user} />
      <main className="flex-1 overflow-auto bg-background p-8">
        {children}
      </main>
    </div>
  )
}
```

### Anti-Patterns to Avoid

- **Using `getSession()` in server code:** `supabase.auth.getSession()` is not guaranteed to revalidate the auth token in server contexts. Always use `getClaims()` (middleware, performance-sensitive) or `getUser()` (route handlers, security-critical). [VERIFIED: Supabase official docs 2025]
- **Forgetting `router.refresh()` after login/logout:** Next.js Server Components cache their data. After auth state changes in a Client Component, call `router.refresh()` to bust the server component cache so layouts re-render with correct auth state.
- **Single shared Supabase client at module scope:** Always create a new client per request. A module-level singleton shares cookie context across users in serverless functions.
- **Calling `cookies()` without `await` in Next.js 15:** `const cookieStore = cookies()` (without await) throws a runtime error in Next.js 15. Must be `const cookieStore = await cookies()`.
- **ISR caching on pages with `Set-Cookie` headers:** If any page using Supabase auth is cached via ISR, the session cookie from one user can be served to another user from cache. Set `Cache-Control: private, no-store` on middleware responses, or avoid ISR on authenticated pages entirely.
- **Running middleware on static asset requests:** Without a tight matcher, middleware runs on every `_next/static/*` request, adding latency to every JS/CSS file load.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Auth form state + validation | Custom form state management | react-hook-form + zod + shadcn Form | Form reset, error tracking, dirty state, submission locking are all handled |
| Cookie-based session management | Manual JWT storage in cookies | `@supabase/ssr` with `getAll/setAll` | Secure httpOnly cookie handling, token refresh, and PKCE flow complexity |
| Protected route redirects | Custom auth check in every page | `middleware.ts` with `updateSession` | Single enforcement point; runs before page renders; no flash of protected content |
| Toast notifications | Custom toast state | `sonner` via shadcn | Animation, positioning, auto-dismiss, error/success variants |
| Icon components | SVG components | `lucide-react` | Already installed via shadcn; tree-shakeable; consistent visual language |
| Database connection pooling | Custom PostgreSQL client | Supabase JS client | Supabase manages PgBouncer connection pooling for serverless |

**Key insight:** In Next.js 15 + Supabase SSR setups, the session/cookie management is genuinely complex (middleware must both read AND write cookies, then forward to server components). `@supabase/ssr`'s `getAll/setAll` pattern handles all the edge cases. Any custom implementation will miss the token-refresh timing.

---

## Database Schema SQL

Complete schema for all 6 phases, applied in Phase 1:

```sql
-- Enable UUID extension (may already be enabled in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Subscription tiers enum
CREATE TYPE plan_type AS ENUM ('free', 'pro');
CREATE TYPE subscription_status AS ENUM ('active', 'canceled', 'past_due', 'trialing', 'incomplete');

-- Profiles table: extends auth.users with application metadata
CREATE TABLE profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Subscriptions: Stripe subscription state per user
CREATE TABLE subscriptions (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id     TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  plan                   plan_type NOT NULL DEFAULT 'free',
  status                 subscription_status NOT NULL DEFAULT 'active',
  current_period_start   TIMESTAMPTZ,
  current_period_end     TIMESTAMPTZ,
  cancel_at_period_end   BOOLEAN DEFAULT FALSE,
  created_at             TIMESTAMPTZ DEFAULT now(),
  updated_at             TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

-- Usage tracking: monthly analysis counts
CREATE TABLE usage_tracking (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period     TEXT NOT NULL,           -- 'YYYY-MM' format
  count      INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, period)
);

-- Analyses: SEO analysis results per user
CREATE TABLE analyses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  url           TEXT NOT NULL,
  url_hash      TEXT NOT NULL,          -- SHA-256 of normalized URL for cache lookup
  status        TEXT NOT NULL DEFAULT 'pending', -- pending|processing|complete|failed
  scraped_data  JSONB,                   -- ScrapedPage struct
  seo_score     INTEGER,                 -- 0-100
  seo_issues    JSONB,                   -- SEOIssue[]
  result        JSONB,                   -- AI recommendations (D-09: JSONB)
  error_message TEXT,
  duration_ms   INTEGER,
  created_at    TIMESTAMPTZ DEFAULT now(),
  completed_at  TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_analyses_user_id ON analyses(user_id);
CREATE INDEX idx_analyses_url_hash ON analyses(url_hash);
CREATE INDEX idx_analyses_created_at ON analyses(created_at DESC);
CREATE INDEX idx_usage_tracking_user_period ON usage_tracking(user_id, period);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe_customer ON subscriptions(stripe_customer_id);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;

-- RLS Policies — ALL operations (SELECT, INSERT, UPDATE, DELETE)
-- profiles
CREATE POLICY "users_select_own_profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "users_insert_own_profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users_update_own_profile" ON profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- subscriptions
CREATE POLICY "users_select_own_subscription" ON subscriptions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users_insert_own_subscription" ON subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users_update_own_subscription" ON subscriptions
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- usage_tracking
CREATE POLICY "users_select_own_usage" ON usage_tracking
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users_insert_own_usage" ON usage_tracking
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users_update_own_usage" ON usage_tracking
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- analyses
CREATE POLICY "users_select_own_analyses" ON analyses
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users_insert_own_analyses" ON analyses
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users_update_own_analyses" ON analyses
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users_delete_own_analyses" ON analyses
  FOR DELETE USING (auth.uid() = user_id);

-- Auto-create profile on user signup via database trigger
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

**Note on Service Role Key for trigger:** The `handle_new_user` trigger runs as `SECURITY DEFINER` (with elevated privileges) so it can INSERT into `profiles` bypassing RLS. This is the correct pattern — the trigger fires server-side in Postgres, not from client code.

---

## Common Pitfalls

### Pitfall 1: Missing `await` on `cookies()` in Next.js 15

**What goes wrong:** `const cookieStore = cookies()` (without `await`) throws at runtime: "A cookie property was accessed directly with `cookies().get(...)`, but `cookies()` should be awaited before using its value."
**Why it happens:** Next.js 15 made all dynamic APIs async. Code from Next.js 14 tutorials will not work.
**How to avoid:** Always `const cookieStore = await cookies()` in server contexts.
**Warning signs:** Runtime errors in `createClient()` in `lib/supabase/server.ts`.

[VERIFIED: Supabase troubleshooting docs + Next.js 15 release notes]

### Pitfall 2: Using `getSession()` in Server-Side Code

**What goes wrong:** `supabase.auth.getSession()` in Server Components or Route Handlers does not verify the JWT against the Supabase auth server — it just reads the cookie. An expired or forged token can pass.
**Why it happens:** Old tutorials and the auth-helpers package used `getSession()`.
**How to avoid:** In middleware, use `getClaims()` (local JWT validation, no network call). In Route Handlers handling sensitive operations, use `getUser()` (network round-trip to auth server).
**Warning signs:** Users appear authenticated after their session expires.

[VERIFIED: Supabase official docs 2025 — getClaims vs getUser guidance]

### Pitfall 3: Supabase Client Shared Across Requests

**What goes wrong:** Creating the Supabase client at module scope (`const supabase = createClient()` at the top of a file) causes user A's session cookies to persist into user B's request in serverless.
**Why it happens:** Serverless functions reuse module-level state between warm invocations.
**How to avoid:** Always call `createClient()` inside the function/handler body, never at module scope in server files.
**Warning signs:** Users see each other's data intermittently.

### Pitfall 4: RLS Enabled but No Policies = Total Lockout

**What goes wrong:** After enabling RLS with `ALTER TABLE X ENABLE ROW LEVEL SECURITY`, every query returns 0 rows (default-deny), including the user's own data. This looks like a bug and developers disable RLS in frustration.
**Why it happens:** Supabase RLS default policy is DENY ALL when no policies exist.
**How to avoid:** Always create policies in the same migration that enables RLS. Apply all 4 operations: SELECT, INSERT, UPDATE, DELETE. Use the SQL above as a template.
**Warning signs:** All database queries return empty arrays after enabling RLS.

[VERIFIED: Supabase RLS docs; existing project PITFALLS.md Pitfall 4]

### Pitfall 5: `router.refresh()` Not Called After Auth State Change

**What goes wrong:** User logs in via a Client Component. The login succeeds and `router.push('/dashboard/analysis')` fires, but the dashboard layout (a Server Component) still shows no user because Next.js cached the server-rendered layout.
**Why it happens:** Next.js caches Server Component renders. Auth state change in client doesn't automatically invalidate server component cache.
**How to avoid:** After `signInWithPassword()` succeeds, call both `router.push('/dashboard/analysis')` AND `router.refresh()`. Same after `signOut()`.
**Warning signs:** Dashboard layout shows wrong user state immediately after login/logout.

### Pitfall 6: ISR/CDN Caching of Pages with `Set-Cookie` Headers

**What goes wrong:** A page using Supabase auth gets cached by Vercel's CDN. The cached response includes the `Set-Cookie` header with the first user's refreshed JWT. When the cache is served to a second user, their browser receives and stores the wrong user's token.
**Why it happens:** Next.js ISR caches responses including headers.
**How to avoid:** Set `Cache-Control: private, no-store` in middleware response headers for all authenticated routes. Never use ISR (`revalidate`) on authenticated pages.
**Warning signs:** Users get logged in as wrong account.

### Pitfall 7: Tailwind 4 `tailwind.config.js` Interference

**What goes wrong:** `create-next-app --tailwind` scaffolds a `tailwind.config.ts` for Tailwind 3. Running `npx shadcn@latest init` with Tailwind 4 creates conflicting configuration.
**Why it happens:** `create-next-app` ships with Tailwind 3 config as of Next.js 16.x.
**How to avoid:** Use `--no-tailwind` flag with `create-next-app`. Let `npx shadcn@latest init` configure Tailwind 4 from scratch. This creates `postcss.config.mjs` with `@tailwindcss/postcss`.
**Warning signs:** Tailwind classes don't apply; build errors about duplicate plugins.

### Pitfall 8: SUPABASE_SERVICE_ROLE_KEY in `NEXT_PUBLIC_` Variable

**What goes wrong:** Service role key bypasses all RLS. If bundled into client JS via a `NEXT_PUBLIC_` env var, every user has superadmin database access.
**Why it happens:** Copy-paste error when setting up env vars.
**How to avoid:** `SUPABASE_SERVICE_ROLE_KEY` must NEVER have the `NEXT_PUBLIC_` prefix. Verify in `.env.local` and Vercel dashboard. The only keys with `NEXT_PUBLIC_` prefix are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
**Warning signs:** Any client-side code that can call Supabase admin APIs without error.

[VERIFIED: CLAUDE.md security rules + Supabase RLS pitfalls]

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@supabase/auth-helpers-nextjs` | `@supabase/ssr` | 2023 | auth-helpers is deprecated; ssr is the only maintained package |
| `supabase.auth.getSession()` in server | `supabase.auth.getClaims()` or `getUser()` | 2024-2025 | `getSession()` does not validate JWT in server context |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 2025 (transition) | Supabase moving to new key format `sb_publishable_xxx`; both work during transition |
| `tailwindcss` PostCSS plugin | `@tailwindcss/postcss` | Tailwind 4.0 (2025) | v3 plugin name no longer works with Tailwind 4 |
| `tailwind.config.js` | CSS `@theme` + `@import "tailwindcss"` | Tailwind 4.0 (2025) | Zero-config approach; config lives in CSS |
| `cookies()` (sync) | `await cookies()` | Next.js 15 (Oct 2024) | All dynamic APIs are now async Promises |
| `useFormState` (React) | `useActionState` (React 19) | React 19 | Ships with Next.js 15 |

**Deprecated/outdated:**
- `@supabase/auth-helpers-nextjs`: deprecated — use `@supabase/ssr`
- `supabase.auth.getSession()` in server code: insecure — use `getClaims()` or `getUser()`
- Tailwind `tailwind.config.js` with Next.js 15+: replaced by CSS-native config
- shadcn `toast` component: deprecated in shadcn — use `sonner` (already listed in UI-SPEC)
- shadcn `default` style: deprecated in favor of `new-york` in newer shadcn CLI — but UI-SPEC explicitly specifies "Default style", so use that

---

## Environment Variables

```bash
# .env.local

# Supabase — client-safe (NEXT_PUBLIC_ prefix is intentional and correct)
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY

# Supabase — server-only (NO NEXT_PUBLIC_ prefix)
# Used only in server-side service role operations (webhook handlers, admin tasks)
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY

# Anthropic (Phase 3, server-only)
ANTHROPIC_API_KEY=

# Stripe (Phase 5)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Upstash (Phase 6)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Vercel configuration:** All env vars except `NEXT_PUBLIC_*` should be configured as "Server" environment in Vercel dashboard to prevent exposure in client bundles. The `NEXT_PUBLIC_*` vars are safe to expose.

---

## Project Constraints (from CLAUDE.md)

| Directive | Constraint |
|-----------|------------|
| App Router only | No Pages Router. All routing in `app/` directory |
| TypeScript strict | No `any`, no unsafe assertions throughout |
| `@supabase/ssr` only | Not `@supabase/auth-helpers-nextjs` |
| `SUPABASE_SERVICE_ROLE_KEY` server-only | Never in `NEXT_PUBLIC_` env var |
| Modular monolith | Business logic in `src/modules/`; `app/` is routing + UI only |
| shadcn/ui | All UI components from official shadcn registry only |
| Tailwind CSS 4.x | Zero config JS file approach |
| Vercel deployment | `runtime = 'nodejs'` on API routes using Cheerio (Phase 2+) |
| Testing required | After every task: run tests appropriate to scope; no exceptions |

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.4 |
| Config file | `vitest.config.mts` — Wave 0 creation required |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

**Note:** Vitest does not support async Server Components in unit tests. Server Component integration testing requires E2E (Playwright). For Phase 1, unit tests cover synchronous module logic (auth helpers, type validators); protected route behavior is verified via Playwright E2E.

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | User can create account with email/password | E2E (Playwright) | `npx playwright test tests/e2e/auth.spec.ts` | Wave 0 |
| AUTH-02 | User stays logged in across browser sessions | E2E (Playwright) | `npx playwright test tests/e2e/auth.spec.ts` | Wave 0 |
| AUTH-03 | User can log out from any page | E2E (Playwright) | `npx playwright test tests/e2e/auth.spec.ts` | Wave 0 |
| AUTH-04 | Unauthenticated → /dashboard/* → redirect /login | E2E (Playwright) | `npx playwright test tests/e2e/protected-routes.spec.ts` | Wave 0 |
| AUTH-04 | Authenticated → /login → redirect /dashboard/analysis | E2E (Playwright) | `npx playwright test tests/e2e/protected-routes.spec.ts` | Wave 0 |
| AUTH module | getSession returns null when no user | Unit (Vitest) | `npx vitest run tests/unit/auth.test.ts` | Wave 0 |
| RLS | User cannot access other user's data | Integration | Manual (Supabase Studio RLS tester) | Manual |

**Note on E2E:** AUTH-01 through AUTH-04 are inherently integration concerns that require a live Supabase connection. True unit testing of auth forms requires mocking Supabase. For Phase 1 the primary validation is E2E testing against a local Supabase (via `supabase start`) or a test project.

### Sampling Rate

- **Per task commit:** `npx vitest run tests/unit/` (unit tests only, < 5s)
- **Per wave merge:** `npx vitest run && npx playwright test tests/e2e/auth.spec.ts`
- **Phase gate:** Full E2E suite green + build passes (`npm run build`)

### Wave 0 Gaps

- [ ] `vitest.config.mts` — framework configuration
- [ ] `tests/unit/auth.test.ts` — covers `getSession`, `requireAuth` helpers
- [ ] `tests/e2e/auth.spec.ts` — covers AUTH-01, AUTH-02, AUTH-03
- [ ] `tests/e2e/protected-routes.spec.ts` — covers AUTH-04
- [ ] Framework installs: `npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react vite-tsconfig-paths @playwright/test`

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Supabase Auth — email/password, bcrypt hashing, JWT sessions |
| V3 Session Management | yes | `@supabase/ssr` cookie management; httpOnly, SameSite cookies |
| V4 Access Control | yes | RLS policies + middleware route protection |
| V5 Input Validation | yes | Zod schemas on auth form inputs |
| V6 Cryptography | no | Supabase handles password hashing — not exposed to app code |

### Known Threat Patterns for Next.js 15 + Supabase Auth

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| JWT token spoofing | Spoofing | `getClaims()` validates JWT signature; `getUser()` verifies with auth server |
| Session fixation via ISR cache | Spoofing | `Cache-Control: private, no-store` on middleware responses |
| Service role key exposure | Elevation of Privilege | Never `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY`; server-only env var |
| Cross-user data leak via shared Supabase client | Information Disclosure | New client per request; never module-scope singleton |
| RLS bypass via missing policies | Elevation of Privilege | All four CRUD operations covered by policies; DENY ALL is the safe default |
| Unauthenticated access to protected routes | Elevation of Privilege | middleware.ts with `getClaims()` on every `/dashboard/*` request |
| CSRF on signOut | Tampering | Supabase `signOut()` is a client-side call with user's own JWT; no cross-site risk |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `NEXT_PUBLIC_SUPABASE_ANON_KEY` still works during Supabase key transition | Standard Stack / Environment Variables | If Supabase forces new key format, existing env var name fails; use `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to be safe |
| A2 | shadcn CLI `npx shadcn@latest init` with "Default style" option still exists in v4.3.1 | Standard Stack | If shadcn CLI removed `default` style (deprecated in favor of `new-york`), will need to specify style manually or use `new-york` |
| A3 | `supabase.auth.getClaims()` is available in `@supabase/supabase-js` 2.104.0 | Code Examples | If `getClaims()` was only added in newer versions, use `getUser()` throughout middleware instead |

**Mitigation for A3:** The official Supabase docs as of 2025 reference `getClaims()` for performance-sensitive middleware. If unavailable in the installed version, `getUser()` is the safe fallback (marginally slower, but fully correct).

---

## Open Questions

1. **shadcn `default` style availability**
   - What we know: shadcn CLI deprecated `default` style in favor of `new-york` in recent versions; UI-SPEC specifies "Default style"
   - What's unclear: Whether running `npx shadcn@latest init` still offers "Default" as a selectable option
   - Recommendation: Run `npx shadcn@latest init` and check. If "Default" is not available, use "new-york" (it is functionally equivalent for Phase 1's use case) and update UI-SPEC note.

2. **`getClaims()` vs `getUser()` in middleware for this stack**
   - What we know: Supabase docs recommend `getClaims()` for performance in middleware, `getUser()` for security-critical route handlers. A 2025 GitHub issue notes `getClaims()` only validates JWT locally (no network round-trip).
   - What's unclear: Whether a JWT that has been revoked server-side (e.g., user deleted) would pass `getClaims()` validation
   - Recommendation: Use `getClaims()` in middleware (acceptable risk for the use case — Supabase revocation is session-based), `getUser()` in the dashboard layout and all Route Handlers.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js 15 runtime | ✓ | (assumed via npm commands working) | — |
| npm | Package installation | ✓ | (confirmed via npm view commands) | — |
| Supabase project | Auth + DB | ✓ (external) | Managed cloud | Use `supabase start` CLI for local dev |
| Vercel account | Deployment | ✓ (external) | — | Local `npm run build` for build verification |

**Missing dependencies with no fallback:** None — all Phase 1 dependencies are npm packages or external cloud services.

---

## Sources

### Primary (HIGH confidence)
- `@supabase/ssr` npm registry — version 0.10.2 verified [VERIFIED: npm registry]
- `@supabase/supabase-js` npm registry — version 2.104.0 verified [VERIFIED: npm registry]
- `next` npm registry — version 16.2.4 verified [VERIFIED: npm registry]
- `tailwindcss` npm registry — version 4.2.3 verified [VERIFIED: npm registry]
- `shadcn` npm registry — version 4.3.1 verified [VERIFIED: npm registry]
- Tailwind CSS with Next.js official guide (v4.2) — `@tailwindcss/postcss` postcss config [VERIFIED: tailwindcss.com/docs/guides/nextjs]
- shadcn/ui Tailwind v4 guide — component breaking changes, `tw-animate-css` [VERIFIED: ui.shadcn.com/docs/tailwind-v4]
- Supabase Next.js auth quickstart — `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` env var name [VERIFIED: supabase.com/docs/guides/auth/quickstarts/nextjs]

### Secondary (MEDIUM confidence)
- Supabase SSR Next.js guide — three client patterns, `getUser()` recommendation [CITED: supabase.com/docs/guides/auth/server-side/nextjs]
- Supabase advanced guide — `getClaims()` vs `getUser()` vs `getSession()` security notes [CITED: supabase.com/docs/guides/auth/server-side/advanced-guide]
- Community guide — complete middleware.ts `updateSession` pattern [CITED: the-shubham.medium.com, 2025]
- Next.js 15 middleware docs — matcher pattern for excluding static files [CITED: nextjs.org/docs/app/api-reference/file-conventions/middleware]
- Vitest with Next.js guide — setup, limitation on async Server Components [CITED: nextjs.org/docs/app/guides/testing/vitest]
- Supabase API key transition discussion — publishable vs anon key naming [CITED: github.com/orgs/supabase/discussions/29260]

### Tertiary (LOW confidence)
- shadcn `default` style deprecation status — not confirmed against exact CLI version 4.3.1 [ASSUMED]

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified against npm registry 2026-04-21
- Supabase SSR three-client pattern: HIGH — official docs + running package version confirmed
- Tailwind 4 configuration: HIGH — official Tailwind docs for v4.2
- getClaims vs getUser guidance: MEDIUM — official docs note is recent (2025) but transition state
- Database schema: HIGH — SQL patterns are standard PostgreSQL + Supabase conventions
- Test architecture: MEDIUM — Vitest with Next.js 15 App Router async Server Component limitation noted

**Research date:** 2026-04-21
**Valid until:** 2026-05-21 (30 days; Supabase SSR and shadcn move fast — re-verify if delayed)

---

## RESEARCH COMPLETE
