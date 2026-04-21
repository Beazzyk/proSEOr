---
phase: 1
plan: "04b"
title: App Shell, Analysis Skeleton & E2E Tests
wave: 4
depends_on:
  - plan: "04a"
autonomous: true
files_modified:
  - src/components/logout-button.tsx
  - src/components/sidebar.tsx
  - src/app/(dashboard)/layout.tsx
  - src/app/(dashboard)/analysis/page.tsx
  - playwright.config.ts
  - tests/e2e/auth.spec.ts
  - tests/e2e/protected-routes.spec.ts
requirements:
  - AUTH-01
  - AUTH-02
  - AUTH-03
  - AUTH-04
must_haves:
  truths:
    - "Sidebar is 240px wide, has 'New Analysis' button, 'Analysis' nav, user email initial, logout button"
    - "Logout button has aria-label='Sign out' and is wrapped in TooltipProvider/Tooltip/TooltipTrigger/TooltipContent"
    - "DashboardLayout calls await requireAuth() as defense-in-depth"
    - "/dashboard/analysis skeleton renders 'Analyze a Page' heading, disabled URL input, disabled 'Analyze Page' button"
    - "All copy exactly matches UI-SPEC Copywriting Contract"
    - "E2E test structure in place for AUTH-01 through AUTH-04"
    - "npm run build exits 0"
  artifacts:
    - path: "src/components/logout-button.tsx"
      provides: "Client Component logout button with accessibility (aria-label, tooltip)"
    - path: "src/components/sidebar.tsx"
      provides: "Server Component sidebar with nav, CTA, user section"
    - path: "src/app/(dashboard)/layout.tsx"
      provides: "Dashboard shell with sidebar + main content area"
    - path: "src/app/(dashboard)/analysis/page.tsx"
      provides: "Phase 1 analysis page skeleton"
    - path: "playwright.config.ts"
      provides: "Playwright E2E test configuration"
  key_links:
    - from: "src/components/sidebar.tsx"
      to: "src/modules/auth/index.ts"
      via: "getSession() for user email display"
    - from: "src/app/(dashboard)/layout.tsx"
      to: "src/modules/auth/index.ts"
      via: "requireAuth() for defense-in-depth protection"
---

# Plan 04b: App Shell, Analysis Skeleton & E2E Tests

## Objective

Build the authenticated app shell: logout button Client Component, sidebar Server Component, (dashboard) route group layout with requireAuth() defense-in-depth, and the /dashboard/analysis skeleton page. Add Playwright config and implement E2E test cases for all 4 AUTH requirements.

---

<threat_model>
## Threat Model (ASVS L1)

| Threat | Control | Mitigation in this plan |
|--------|---------|------------------------|
| Auth bypass via direct URL navigation | ASVS V4.1 | DashboardLayout calls requireAuth() server-side — second defense layer after middleware |
| XSS in user-controlled content (email display) | ASVS V5.3 | React escapes email string; no dangerouslySetInnerHTML |
| Icon-only interactive elements inaccessible | ASVS V6.2 | Logout button has aria-label="Sign out" + visible Tooltip |
</threat_model>

---

<tasks>

<task id="01-04b-01" type="execute">
<title>Create logout button client component</title>
<read_first>
- src/lib/supabase/client.ts (browser client for signOut)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (App Shell — bottom user section; Accessibility Contracts — logout button; Implementation Notes #7 — exact tooltip pattern)
</read_first>
<action>
Create src/components/logout-button.tsx:

```tsx
"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      toast.error("Sign out failed. Please try again.");
      return;
    }

    router.push("/login");
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Sign out</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
```

This is the exact pattern from UI-SPEC Implementation Notes #7. Logout fires immediately with no confirmation dialog (UI-SPEC: "Logout is not destructive").
</action>
<acceptance_criteria>
- src/components/logout-button.tsx exists
- File contains `"use client"`
- File contains `aria-label="Sign out"` on Button (exact string per UI-SPEC accessibility contract)
- File contains `<TooltipContent>Sign out</TooltipContent>` (exact copy per UI-SPEC)
- File contains `<TooltipProvider>` as outer wrapper
- File contains `supabase.auth.signOut()`
- File contains `router.push("/login")` on success
- File contains `toast.error("Sign out failed. Please try again.")` on error
</acceptance_criteria>
</task>

<task id="01-04b-02" type="execute">
<title>Create sidebar Server Component</title>
<read_first>
- src/components/logout-button.tsx (just created — used in user section)
- src/modules/auth/index.ts (getSession — reads current user for email display)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (App Shell Layout — sidebar structure: 240px width, 56px logo area, nav, CTA, user section)
</read_first>
<action>
Create src/components/sidebar.tsx:

```tsx
import Link from "next/link";
import { BarChart2, Plus } from "lucide-react";

import { getSession } from "@/modules/auth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LogoutButton } from "@/components/logout-button";

export async function Sidebar() {
  const user = await getSession();
  const emailInitial = user?.email?.[0]?.toUpperCase() ?? "U";
  const emailDisplay = user?.email ?? "";

  return (
    <aside className="w-[240px] h-screen bg-card border-r flex flex-col flex-shrink-0">
      {/* Logo area — 56px tall per UI-SPEC */}
      <div className="h-[56px] flex items-center px-4 gap-2">
        <BarChart2 className="h-5 w-5" />
        <span className="text-sm font-semibold">ProSEOr</span>
      </div>

      {/* Primary nav */}
      <nav className="flex-1 px-2 py-2">
        <Link href="/dashboard/analysis">
          <Button
            variant="ghost"
            className="w-full justify-start h-[40px] px-2 text-sm font-semibold"
          >
            Analysis
          </Button>
        </Link>
      </nav>

      <Separator />

      {/* New Analysis CTA — always visible, default variant (accent) */}
      <div className="px-2 py-3">
        <Link href="/dashboard/analysis">
          <Button className="w-full h-[44px] font-semibold gap-2">
            <Plus className="h-4 w-4" />
            New Analysis
          </Button>
        </Link>
      </div>

      <Separator />

      {/* User section */}
      <div className="flex items-center gap-2 px-4 py-3">
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarFallback className="text-sm">{emailInitial}</AvatarFallback>
        </Avatar>
        <span className="text-sm text-muted-foreground truncate flex-1">
          {emailDisplay}
        </span>
        <LogoutButton />
      </div>
    </aside>
  );
}
```

Sidebar is a Server Component (async) — reads session on server. LogoutButton is the Client Component child for interactive logout.
</action>
<acceptance_criteria>
- src/components/sidebar.tsx exists
- File does NOT contain `"use client"` (Server Component)
- File exports `async function Sidebar`
- File contains `w-[240px]` (exact sidebar width per UI-SPEC)
- File contains `h-[56px]` logo area (exact per UI-SPEC)
- File contains `"New Analysis"` button text (exact copy per UI-SPEC)
- File contains `"Analysis"` nav item linking to `/dashboard/analysis`
- File contains `<LogoutButton />`
- File contains `BarChart2` icon (per UI-SPEC)
- File contains `Plus` icon in "New Analysis" button (per UI-SPEC)
</acceptance_criteria>
</task>

<task id="01-04b-03" type="execute">
<title>Create (dashboard) route group layout</title>
<read_first>
- src/components/sidebar.tsx (just created)
- src/modules/auth/index.ts (requireAuth — defense-in-depth protection)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (App Shell Layout — two-column: sidebar 240px + flex-1 main, main padding 32px = p-8)
</read_first>
<action>
Create src/app/(dashboard)/layout.tsx:

```tsx
import { requireAuth } from "@/modules/auth";
import { Sidebar } from "@/components/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Defense-in-depth: middleware is the primary gate; requireAuth() is the secondary check.
  // If middleware somehow passes an unauthenticated request, this redirects to /login.
  await requireAuth();

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto bg-background p-8">
        {children}
      </main>
    </div>
  );
}
```

`p-8` = 32px padding = xl spacing token per UI-SPEC.
</action>
<acceptance_criteria>
- src/app/(dashboard)/layout.tsx exists
- File contains `await requireAuth()`
- File contains `<Sidebar />`
- File contains `flex h-screen` on outer div
- File contains `p-8` on main (32px = xl spacing per UI-SPEC)
- File contains `overflow-auto` on main
- `npm run build` exits 0
</acceptance_criteria>
</task>

<task id="01-04b-04" type="execute">
<title>Create analysis page skeleton</title>
<read_first>
- src/app/(dashboard)/layout.tsx (layout this page inherits)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (/dashboard/analysis skeleton section — exact content: heading, input placeholder, button text, helper text)
</read_first>
<action>
Create src/app/(dashboard)/analysis/page.tsx:

```tsx
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AnalysisPage() {
  return (
    <div>
      <h1 className="text-[20px] font-semibold mb-6">Analyze a Page</h1>
      <div className="flex gap-2 max-w-[480px]">
        <Input
          placeholder="https://example.com"
          className="flex-1"
          disabled
        />
        <Button disabled>
          <Search className="h-4 w-4 mr-2" />
          Analyze Page
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Paste any public URL to get your SEO score and AI recommendations.
      </p>
    </div>
  );
}
```

Phase 1 skeleton: both input and button are `disabled` — confirms routing and shell render correctly. Phase 4 replaces this file entirely with the full implementation.
</action>
<acceptance_criteria>
- src/app/(dashboard)/analysis/page.tsx exists
- File contains `"Analyze a Page"` heading (exact copy per UI-SPEC)
- File contains `placeholder="https://example.com"` (exact copy per UI-SPEC)
- File contains `"Analyze Page"` button text (exact copy per UI-SPEC)
- File contains `"Paste any public URL to get your SEO score and AI recommendations."` (exact copy per UI-SPEC)
- File contains `Search` lucide icon (per UI-SPEC)
- Both Input and Button have `disabled` attribute
- `npm run build` exits 0
</acceptance_criteria>
</task>

<task id="01-04b-05" type="execute">
<title>Configure Playwright and implement E2E tests</title>
<read_first>
- tests/e2e/auth.spec.ts (stubs from Plan 01b)
- tests/e2e/protected-routes.spec.ts (stubs from Plan 01b)
- .planning/phases/01-next-js-scaffold-auth-database/01-VALIDATION.md (Per-Task Verification Map — E2E requirements)
</read_first>
<action>
Create playwright.config.ts at project root:

```typescript
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
});
```

Replace tests/e2e/auth.spec.ts with concrete test cases:

```typescript
import { test, expect } from "@playwright/test";

const TEST_EMAIL = `test-${Date.now()}@example.com`;
const TEST_PASSWORD = "Password123!";

test.describe("Authentication flows (AUTH-01, AUTH-02, AUTH-03)", () => {
  test("AUTH-01: user can sign up with email and password", async ({ page }) => {
    await page.goto("/signup");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL("/dashboard/analysis");
    await expect(page.getByRole("heading", { name: "Analyze a Page" })).toBeVisible();
  });

  test("AUTH-02: authenticated session persists after page refresh", async ({ page }) => {
    await page.goto("/dashboard/analysis");
    await page.reload();
    await expect(page).toHaveURL("/dashboard/analysis");
    await expect(page.getByRole("heading", { name: "Analyze a Page" })).toBeVisible();
  });

  test("AUTH-03: user can log out from dashboard", async ({ page }) => {
    await page.goto("/dashboard/analysis");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/login");
  });
});
```

Replace tests/e2e/protected-routes.spec.ts:

```typescript
import { test, expect } from "@playwright/test";

test.describe("Protected route redirects (AUTH-04)", () => {
  test("unauthenticated access to /dashboard/analysis redirects to /login", async ({
    page,
    context,
  }) => {
    await context.clearCookies();
    await page.goto("/dashboard/analysis");
    await expect(page).toHaveURL("/login");
  });

  test("authenticated user visiting /login redirects to /dashboard/analysis", async ({
    page,
  }) => {
    // Requires a pre-authenticated session (storageState fixture — set up in Phase 4 E2E work)
    test.skip(true, "Requires storageState fixture — implement in Phase 4 E2E expansion");
  });
});
```
</action>
<acceptance_criteria>
- playwright.config.ts exists at project root
- playwright.config.ts contains `baseURL`
- playwright.config.ts contains `webServer` config
- tests/e2e/auth.spec.ts contains test case with name including "AUTH-01"
- tests/e2e/auth.spec.ts contains test case with name including "AUTH-02"
- tests/e2e/auth.spec.ts contains test case with name including "AUTH-03"
- tests/e2e/protected-routes.spec.ts contains test for unauthenticated /dashboard access
- `npx vitest run tests/unit/` exits 0 (unit tests unaffected)
</acceptance_criteria>
</task>

</tasks>

---

<verification>
1. `npm run build` exits 0
2. `grep "aria-label=\"Sign out\"" src/components/logout-button.tsx` returns a match
3. `grep "await requireAuth" src/app/(dashboard)/layout.tsx` returns a match
4. `grep "Analyze a Page" src/app/(dashboard)/analysis/page.tsx` returns a match
5. `grep "router.refresh" src/app/(auth)/login/page.tsx` returns a match (set in Plan 04a)
6. `ls src/app/(auth)/` lists layout.tsx, login/, signup/
7. `ls src/app/(dashboard)/` lists layout.tsx, analysis/
8. `npx vitest run tests/unit/` exits 0
</verification>
