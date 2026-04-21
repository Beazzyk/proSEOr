---
phase: 1
plan: "01b"
title: Env Variables & Test Infrastructure
wave: 1
depends_on:
  - plan: "01a"
autonomous: true
files_modified:
  - .env.local
  - .env.example
  - vitest.config.mts
  - tests/unit/auth.test.ts
  - tests/e2e/auth.spec.ts
  - tests/e2e/protected-routes.spec.ts
requirements:
  - AUTH-01
  - AUTH-02
  - AUTH-03
  - AUTH-04
must_haves:
  truths:
    - ".env.example exists with SUPABASE_SERVICE_ROLE_KEY as server-only (no NEXT_PUBLIC_ prefix)"
    - ".env.local is listed in .gitignore"
    - "vitest.config.mts exists and npx vitest run tests/unit/ exits 0"
    - "Wave 0 test stubs exist for unit, E2E auth, and E2E protected-routes"
  artifacts:
    - path: ".env.example"
      provides: "Template for all 6-phase env vars with security annotations"
    - path: "vitest.config.mts"
      provides: "Vitest configuration with jsdom environment"
    - path: "tests/unit/auth.test.ts"
      provides: "Unit test stubs for auth module (AUTH-01 through AUTH-03)"
    - path: "tests/e2e/auth.spec.ts"
      provides: "E2E test stubs for AUTH-01, AUTH-02, AUTH-03"
    - path: "tests/e2e/protected-routes.spec.ts"
      provides: "E2E test stubs for AUTH-04"
---

# Plan 01b: Env Variables & Test Infrastructure

## Objective

Create the environment variable template with correct security annotations, gitignore verification, and install the Wave 0 test infrastructure (Vitest + Playwright) with test stubs for all AUTH requirements.

---

<threat_model>
## Threat Model (ASVS L1)

| Threat | Control | Mitigation in this plan |
|--------|---------|------------------------|
| Sensitive keys committed to git | ASVS V14.2 | .gitignore includes .env.local; .env.example has placeholder values only |
| SUPABASE_SERVICE_ROLE_KEY leaked to client | ASVS V14.2 | .env.example explicitly marks it as server-only with no NEXT_PUBLIC_ prefix |
| Test secrets in source | ASVS V14.2 | Test files use environment variables, not hardcoded credentials |
</threat_model>

---

<tasks>

<task id="01-01b-01" type="execute">
<title>Create environment variable files</title>
<read_first>
- .planning/phases/01-next-js-scaffold-auth-database/01-RESEARCH.md (Environment Variables section)
- .planning/STATE.md (Key Decisions — SUPABASE_SERVICE_ROLE_KEY never in NEXT_PUBLIC_)
- .gitignore (verify .env.local is listed)
</read_first>
<action>
Create .env.example at project root (all phases, placeholders only — never real values):

```bash
# =============================================================
# ProSEOr — Environment Variables
# Copy to .env.local and fill in real values.
# NEXT_PUBLIC_ vars are safe for client bundles.
# All other vars are server-only — never expose via NEXT_PUBLIC_.
# =============================================================

# Supabase — client-safe (NEXT_PUBLIC_ is intentional and correct for these)
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY

# Supabase — SERVER-ONLY (never add NEXT_PUBLIC_ prefix)
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY

# Anthropic (Phase 3, server-only)
ANTHROPIC_API_KEY=

# Stripe (Phase 5)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Upstash Redis (Phase 6)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Create .env.local (gitignored, same structure, developer fills in real values):
```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Verify .gitignore contains `.env.local` — add it if missing.
</action>
<acceptance_criteria>
- .env.example exists at project root
- .env.example contains `NEXT_PUBLIC_SUPABASE_URL=`
- .env.example contains `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`
- .env.example contains `SUPABASE_SERVICE_ROLE_KEY=` with no NEXT_PUBLIC_ prefix
- .env.example contains `ANTHROPIC_API_KEY=`
- .env.example contains `STRIPE_SECRET_KEY=`
- .env.local exists at project root
- .gitignore contains `.env.local`
- `grep -c "NEXT_PUBLIC_SERVICE_ROLE" .env.example` returns 0 (service role NOT in NEXT_PUBLIC_ var)
</acceptance_criteria>
</task>

<task id="01-01b-02" type="execute">
<title>Install test framework (Wave 0)</title>
<read_first>
- .planning/phases/01-next-js-scaffold-auth-database/01-VALIDATION.md (Test Infrastructure and Wave 0 Requirements)
- package.json (current devDependencies)
</read_first>
<action>
Install Vitest and Playwright:
```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event vite-tsconfig-paths @playwright/test
npx playwright install chromium
```

Create vitest.config.mts at project root:
```typescript
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
    exclude: ["tests/e2e/**"],
  },
});
```

Add test scripts to package.json scripts object:
```json
"test": "vitest run",
"test:unit": "vitest run tests/unit/",
"test:e2e": "playwright test tests/e2e/"
```
</action>
<acceptance_criteria>
- vitest.config.mts exists at project root
- vitest.config.mts contains `environment: "jsdom"`
- package.json contains `"vitest"` in devDependencies
- package.json contains `"@playwright/test"` in devDependencies
- package.json scripts contains `"test:unit"`
</acceptance_criteria>
</task>

<task id="01-01b-03" type="execute">
<title>Create Wave 0 test stubs</title>
<read_first>
- .planning/phases/01-next-js-scaffold-auth-database/01-VALIDATION.md (Wave 0 Requirements section — exact file list)
- vitest.config.mts (test include patterns)
</read_first>
<action>
Create tests/unit/auth.test.ts (stubs — real tests added in Plan 01-03b):
```typescript
import { describe, it } from "vitest";

describe("auth module", () => {
  it.todo("getSession returns null when no active session");
  it.todo("getSession returns user when authenticated");
  it.todo("requireAuth redirects to /login when no session");
  it.todo("requireAuth returns user when authenticated");
});
```

Create tests/e2e/auth.spec.ts (stubs):
```typescript
import { test } from "@playwright/test";

test.describe("Authentication flows (AUTH-01, AUTH-02, AUTH-03)", () => {
  test.todo("AUTH-01: user can sign up with email and password");
  test.todo("AUTH-02: authenticated session persists after page refresh");
  test.todo("AUTH-03: user can log out from dashboard");
});
```

Create tests/e2e/protected-routes.spec.ts (stubs):
```typescript
import { test } from "@playwright/test";

test.describe("Protected route redirects (AUTH-04)", () => {
  test.todo("unauthenticated access to /dashboard/analysis redirects to /login");
  test.todo("authenticated user visiting /login redirects to /dashboard/analysis");
});
```
</action>
<acceptance_criteria>
- tests/unit/auth.test.ts exists
- tests/e2e/auth.spec.ts exists
- tests/e2e/protected-routes.spec.ts exists
- `npx vitest run tests/unit/` exits 0 (todo stubs pass)
</acceptance_criteria>
</task>

</tasks>

---

<verification>
1. `grep "SUPABASE_SERVICE_ROLE_KEY" .env.example | grep -v "NEXT_PUBLIC"` returns a match
2. `grep ".env.local" .gitignore` returns a match
3. `npx vitest run tests/unit/` exits 0
4. `ls tests/e2e/` lists auth.spec.ts and protected-routes.spec.ts
</verification>
