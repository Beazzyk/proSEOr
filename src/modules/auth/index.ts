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
