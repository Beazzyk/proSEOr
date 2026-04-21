---
phase: 1
plan: "04a"
title: Auth Pages (Login & Signup)
wave: 4
depends_on:
  - plan: "03a"
  - plan: "03b"
autonomous: true
files_modified:
  - src/app/(auth)/layout.tsx
  - src/app/(auth)/login/page.tsx
  - src/app/(auth)/signup/page.tsx
requirements:
  - AUTH-01
  - AUTH-02
  - AUTH-03
must_haves:
  truths:
    - "Login page copy matches UI-SPEC exactly: 'Sign in to ProSEOr' CTA, 'Don't have an account? Sign up' link"
    - "Signup page copy matches UI-SPEC exactly: 'Create your account' heading, 'Create account' CTA"
    - "Both pages call router.refresh() after router.replace() on success"
    - "Loading spinner (Loader2 from lucide-react) shows during auth submission"
    - "Inline FormMessage for field validation errors; sonner toast for server errors"
    - "npm run build exits 0"
  artifacts:
    - path: "src/app/(auth)/layout.tsx"
      provides: "Centered auth card layout (no sidebar)"
    - path: "src/app/(auth)/login/page.tsx"
      provides: "Login form wired to Supabase signInWithPassword"
    - path: "src/app/(auth)/signup/page.tsx"
      provides: "Signup form wired to Supabase signUp"
  key_links:
    - from: "src/app/(auth)/login/page.tsx"
      to: "Supabase Auth"
      via: "supabase.auth.signInWithPassword() via browser client"
    - from: "src/app/(auth)/signup/page.tsx"
      to: "Supabase Auth"
      via: "supabase.auth.signUp() via browser client"
---

# Plan 04a: Auth Pages (Login & Signup)

## Objective

Build the (auth) route group with login and signup pages exactly matching the UI-SPEC screen contracts, copywriting contract, accessibility contracts, and interaction contracts. Both forms wire to Supabase, use shadcn Form + react-hook-form + Zod validation, and handle loading states, field errors, and server errors correctly.

---

<threat_model>
## Threat Model (ASVS L1)

| Threat | Control | Mitigation in this plan |
|--------|---------|------------------------|
| Password visible in DOM | ASVS V9.1 | type="password" on all password inputs; never type="text" |
| XSS via error message interpolation | ASVS V5.3 | React escapes all interpolated values; no dangerouslySetInnerHTML |
| CSRF on form submission | ASVS V4.2 | Supabase Auth uses SameSite cookies; no custom CSRF token needed |
| Auth route in browser history after login | ASVS V3.3 | router.replace() (not push) — auth pages do not appear in back-navigation history |
</threat_model>

---

<tasks>

<task id="01-04a-01" type="execute">
<title>Create (auth) route group layout</title>
<read_first>
- src/app/layout.tsx (root layout — already has Toaster and Inter)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (/login screen contract — single-column centered, max-width 400px, bg-background)
</read_first>
<action>
Create src/app/(auth)/layout.tsx:

```tsx
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      {children}
    </div>
  );
}
```

No sidebar. This layout wraps /login and /signup only. The `bg-background` CSS variable is zinc-50 in light mode per the UI-SPEC color table.
</action>
<acceptance_criteria>
- src/app/(auth)/layout.tsx exists
- File contains `min-h-screen`
- File contains `items-center justify-center`
- File contains `bg-background`
- File does NOT import any sidebar or dashboard component
</acceptance_criteria>
</task>

<task id="01-04a-02" type="execute">
<title>Create login page</title>
<read_first>
- src/app/(auth)/layout.tsx (layout it renders inside)
- src/lib/supabase/client.ts (browser client for auth)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (/login screen contract; copywriting contract; interaction contracts — Auth Form Submission Flow; accessibility contracts)
- src/components/ui/button.tsx, card.tsx, input.tsx, label.tsx, form.tsx, sonner.tsx (components to use)
</read_first>
<action>
Create src/app/(auth)/login/page.tsx:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginForm) {
    setIsLoading(true);
    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setIsLoading(false);
      if (error.message.toLowerCase().includes("invalid login credentials")) {
        toast.error("Incorrect email or password.");
      } else {
        toast.error("Something went wrong. Please try again.");
      }
      return;
    }

    router.replace("/dashboard/analysis");
    router.refresh();
  }

  return (
    <div className="w-full max-w-[400px] px-4">
      <p className="text-center text-[28px] font-semibold leading-[1.15] mb-8">
        ProSEOr
      </p>
      <Card>
        <CardHeader>
          <CardTitle className="text-[20px] font-semibold">
            Sign in to your account
          </CardTitle>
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
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        autoComplete="email"
                        {...field}
                      />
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
                      <Input
                        type="password"
                        placeholder="••••••••"
                        autoComplete="current-password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin mr-2 h-4 w-4" />
                    <span className="sr-only">Signing in...</span>
                  </>
                ) : (
                  "Sign in to ProSEOr"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="underline hover:text-foreground">
              Sign up
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
```

Key: `router.replace()` then `router.refresh()` — replace prevents auth pages appearing in browser history; refresh busts the Server Component session cache so the dashboard layout re-reads the new session.
</action>
<acceptance_criteria>
- src/app/(auth)/login/page.tsx exists
- File contains `"use client"`
- File contains `"Sign in to ProSEOr"` button text (exact copy per UI-SPEC)
- File contains `"Don't have an account?"` text and link to /signup (exact copy per UI-SPEC)
- File contains `router.replace("/dashboard/analysis")`
- File contains `router.refresh()` immediately after router.replace() (session cache bust)
- File contains `aria-busy={isLoading}` on submit Button
- File contains `<Loader2` spinner for loading state
- File contains `toast.error(` for server errors (NOT inline FormMessage for server errors)
- File contains `<FormMessage />` for inline field validation errors
- File uses `type="password"` on password input
- `npm run build` exits 0
</acceptance_criteria>
</task>

<task id="01-04a-03" type="execute">
<title>Create signup page</title>
<read_first>
- src/app/(auth)/login/page.tsx (same structure — read for pattern reference)
- .planning/phases/01-next-js-scaffold-auth-database/01-UI-SPEC.md (/signup screen contract; copywriting contract)
</read_first>
<action>
Create src/app/(auth)/signup/page.tsx:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const signupSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

type SignupForm = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: SignupForm) {
    setIsLoading(true);
    const supabase = createClient();

    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setIsLoading(false);
      if (error.message.toLowerCase().includes("already registered")) {
        toast.error(
          "An account with this email already exists. Sign in instead."
        );
      } else {
        toast.error("Something went wrong. Please try again.");
      }
      return;
    }

    router.replace("/dashboard/analysis");
    router.refresh();
  }

  return (
    <div className="w-full max-w-[400px] px-4">
      <p className="text-center text-[28px] font-semibold leading-[1.15] mb-8">
        ProSEOr
      </p>
      <Card>
        <CardHeader>
          <CardTitle className="text-[20px] font-semibold">
            Create your account
          </CardTitle>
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
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        autoComplete="email"
                        {...field}
                      />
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
                      <Input
                        type="password"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                aria-busy={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin mr-2 h-4 w-4" />
                    <span className="sr-only">Creating account...</span>
                  </>
                ) : (
                  "Create account"
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="underline hover:text-foreground">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
```

No password confirmation field per UI-SPEC. `router.refresh()` after `router.replace()` for session cache bust.
</action>
<acceptance_criteria>
- src/app/(auth)/signup/page.tsx exists
- File contains `"Create your account"` in CardTitle (exact copy per UI-SPEC)
- File contains `"Create account"` button text (exact copy per UI-SPEC)
- File contains `"Already have an account?"` text and link to /login (exact copy per UI-SPEC)
- File contains `supabase.auth.signUp(`
- File contains `router.replace("/dashboard/analysis")`
- File contains `router.refresh()` after router.replace() (session cache bust)
- File does NOT contain a second password confirmation field
- File uses `type="password"` on password input
- `npm run build` exits 0
</acceptance_criteria>
</task>

</tasks>

---

<verification>
1. `grep "router.refresh()" src/app/(auth)/login/page.tsx` returns a match
2. `grep "router.refresh()" src/app/(auth)/signup/page.tsx` returns a match
3. `grep "Sign in to ProSEOr" src/app/(auth)/login/page.tsx` returns a match
4. `grep "Create account" src/app/(auth)/signup/page.tsx` returns a match
5. `npm run build` exits 0
</verification>
