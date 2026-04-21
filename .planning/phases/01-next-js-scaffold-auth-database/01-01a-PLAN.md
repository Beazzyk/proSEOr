---
phase: 1
plan: "01a"
title: Project Scaffold, Tailwind & shadcn
wave: 1
depends_on: []
autonomous: true
files_modified:
  - package.json
  - tsconfig.json
  - next.config.ts
  - src/app/globals.css
  - src/app/layout.tsx
  - components.json
  - src/components/ui/button.tsx
  - src/components/ui/input.tsx
  - src/components/ui/label.tsx
  - src/components/ui/form.tsx
  - src/components/ui/card.tsx
  - src/components/ui/separator.tsx
  - src/components/ui/sonner.tsx
  - src/components/ui/avatar.tsx
  - src/components/ui/tooltip.tsx
requirements:
  - AUTH-01
  - AUTH-02
  - AUTH-03
  - AUTH-04
must_haves:
  truths:
    - "npm run build exits 0 with no TypeScript errors"
    - "TypeScript strict mode is enabled in tsconfig.json"
    - "Tailwind 4.x syntax in globals.css: @import \"tailwindcss\" (NOT @tailwind base/components/utilities)"
    - "components.json exists with baseColor: zinc and cssVariables: true"
    - "All 9 shadcn components installed in src/components/ui/"
    - "Inter font loaded via next/font/google in root layout"
    - "Sonner Toaster mounted once in root layout.tsx"
  artifacts:
    - path: "src/app/layout.tsx"
      provides: "Root layout with Inter font and Sonner Toaster"
    - path: "src/app/globals.css"
      provides: "Tailwind 4.x CSS with shadcn zinc theme tokens"
    - path: "components.json"
      provides: "shadcn configuration (zinc base, CSS variables, default style)"
    - path: "src/components/ui/"
      provides: "9 shadcn components: button, input, label, form, card, separator, sonner, avatar, tooltip"
---

# Plan 01a: Project Scaffold, Tailwind & shadcn

## Objective

Bootstrap the Next.js 15 App Router project with TypeScript strict mode, configure Tailwind CSS 4.x via shadcn/ui, install all required shadcn components, and wire Inter font with Sonner Toaster in the root layout.

---

<threat_model>
## Threat Model (ASVS L1)

| Threat | Control | Mitigation in this plan |
|--------|---------|------------------------|
| Outdated dependencies with known CVEs | ASVS V14.1 | Use latest stable versions from npm; run `npm audit` as part of verify step |
| Supply chain via third-party shadcn registries | ASVS V14.2 | Only install from official shadcn registry (`npx shadcn@latest add`) — no third-party registries |
</threat_model>

---

<tasks>

<task id="01-01a-01" type="execute">
<title>Bootstrap Next.js 15 project</title>
<read_first>
- CLAUDE.md (project rules — App Router only, TypeScript strict, src/ dir, no Pages Router)
- .planning/phases/01-next-js-scaffold-auth-database/01-CONTEXT.md (D-10, D-11, D-13, D-14)
</read_first>
<action>
Run from project root (the ProSEOr directory):

```bash
npx create-next-app@latest . \
  --typescript \
  --app \
  --no-tailwind \
  --eslint \
  --src-dir \
  --import-alias "@/*" \
  --no-git
```

Use `--no-tailwind` so create-next-app does NOT set up Tailwind 3.x — shadcn init will configure Tailwind 4.x.

After scaffold, verify tsconfig.json has all required compilerOptions. Edit tsconfig.json to ensure:
```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```
</action>
<acceptance_criteria>
- package.json contains `"next": "15` (version starts with 15)
- tsconfig.json contains `"strict": true`
- tsconfig.json contains `"noUncheckedIndexedAccess": true`
- src/app/page.tsx exists
- Directory structure has src/ at root level
</acceptance_criteria>
</task>

<task id="01-01a-02" type="execute">
<title>Initialize shadcn/ui with Tailwind 4.x</title>
<read_first>
- src/app/globals.css (current state post create-next-app)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (Design System — Default style, Zinc base, CSS variables yes)
- .planning/phases/01-next-js-scaffold-auth-database/01-RESEARCH.md (Tailwind 4.x section)
</read_first>
<action>
Run:
```bash
npx shadcn@latest init
```

When prompted:
- Style: **Default** (if "Default" is not available in CLI, use **new-york** — both are functionally equivalent for Phase 1)
- Base color: **Zinc**
- CSS variables: **Yes**

After init, verify Tailwind 4.x is configured correctly. The globals.css must contain:
```css
@import "tailwindcss";
```
NOT the Tailwind 3.x syntax (`@tailwind base; @tailwind components; @tailwind utilities;`).

Install PostCSS plugin if missing:
```bash
npm install -D @tailwindcss/postcss
```

Ensure postcss.config.mjs contains:
```js
const config = { plugins: { "@tailwindcss/postcss": {} } };
export default config;
```

Verify components.json:
```json
{
  "style": "default",
  "tailwind": {
    "css": "src/app/globals.css",
    "baseColor": "zinc",
    "cssVariables": true
  }
}
```
</action>
<acceptance_criteria>
- components.json exists at project root
- components.json contains `"baseColor": "zinc"`
- components.json contains `"cssVariables": true`
- src/app/globals.css contains `@import "tailwindcss"`
- src/app/globals.css does NOT contain `@tailwind base`
- src/lib/utils.ts exists (created by shadcn init)
- `npm run build` exits 0
</acceptance_criteria>
</task>

<task id="01-01a-03" type="execute">
<title>Install shadcn components</title>
<read_first>
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (Component Inventory section — exact list of required components)
- components.json (current shadcn config)
</read_first>
<action>
Install all Phase 1 shadcn components from the official registry only:

```bash
npx shadcn@latest add button input label form card separator sonner avatar tooltip
```

This installs into src/components/ui/. Do NOT install from any third-party registries.

Also install react-hook-form and zod (required by shadcn Form component):
```bash
npm install react-hook-form @hookform/resolvers zod
```
</action>
<acceptance_criteria>
- src/components/ui/button.tsx exists
- src/components/ui/input.tsx exists
- src/components/ui/label.tsx exists
- src/components/ui/form.tsx exists
- src/components/ui/card.tsx exists
- src/components/ui/separator.tsx exists
- src/components/ui/sonner.tsx exists
- src/components/ui/avatar.tsx exists
- src/components/ui/tooltip.tsx exists
- package.json contains `"react-hook-form"`
- package.json contains `"zod"`
- `npm run build` exits 0
</acceptance_criteria>
</task>

<task id="01-01a-04" type="execute">
<title>Configure Inter font and root layout</title>
<read_first>
- src/app/layout.tsx (current state post shadcn init)
- src/app/globals.css (current state)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (Typography — Inter font; Implementation Notes #5 — Toaster in root layout)
</read_first>
<action>
Rewrite src/app/layout.tsx:

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "ProSEOr",
  description: "AI-powered SEO optimization",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
```

Append to src/app/globals.css (after the `@import "tailwindcss"` block):
```css
@theme {
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
}
```
</action>
<acceptance_criteria>
- src/app/layout.tsx contains `import { Inter } from "next/font/google"`
- src/app/layout.tsx contains `import { Toaster } from "@/components/ui/sonner"`
- src/app/layout.tsx contains `<Toaster />`
- src/app/layout.tsx contains `inter.variable`
- src/app/globals.css contains `--font-sans`
- `npm run build` exits 0
</acceptance_criteria>
</task>

</tasks>

---

<verification>
1. `npm run build` exits 0
2. `cat components.json | grep baseColor` returns `"baseColor": "zinc"`
3. `grep "@import \"tailwindcss\"" src/app/globals.css` returns a match
4. `ls src/components/ui/` lists all 9 components
5. `grep "Inter" src/app/layout.tsx` returns a match
6. `grep "Toaster" src/app/layout.tsx` returns a match
</verification>
