import { test } from "@playwright/test";

test.describe("Protected route redirects (AUTH-04)", () => {
  test.todo("unauthenticated access to /dashboard/analysis redirects to /login");
  test.todo("authenticated user visiting /login redirects to /dashboard/analysis");
});
