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
