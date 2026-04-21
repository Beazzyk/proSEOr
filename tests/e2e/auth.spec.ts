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
