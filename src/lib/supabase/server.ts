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

/**
 * Service-role client — bypasses RLS for trusted server-side writes.
 * Uses SUPABASE_SERVICE_ROLE_KEY (server-only, never NEXT_PUBLIC_).
 * Use for: analysis persistence, token writes, usage tracking, ownership-checked writes.
 */
export async function createServiceClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        // Service role client does not manage session cookies
        setAll() {},
      },
    }
  );
}
