import { test, expect } from "@playwright/test";

test.describe("Trash Page (unauthenticated)", () => {
  test("should redirect to landing", async ({ page }) => {
    await page.goto("/trash");
    await expect(page.locator("text=Transforme vídeos em")).toBeVisible();
  });
});

test.describe("Trash Page (authenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/v1/auth/login", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ access_token: "fake-token", token_type: "bearer" }),
      });
    });

    await page.route("**/api/v1/auth/me", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({
          id: 1,
          email: "teste@teste.com",
          first_name: "Teste",
          last_name: "Usuario",
          full_name: "Teste Usuario",
          role: "usuario",
          tier: 1,
          created_at: "2026-01-01T00:00:00Z",
          is_active: true,
        }),
      });
    });

    await page.goto("/login");
    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="password"]').fill("senha123");
    await page.locator("button[type='submit']").click();
    await page.waitForURL("/");
  });

  test("should render trash page", async ({ page }) => {
    await page.route("**/api/v1/videos/trash", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ videos: [], count: 0 }),
      });
    });

    await page.goto("/trash");
    await expect(page.getByRole("heading", { name: "Lixeira" })).toBeVisible({ timeout: 10000 });
  });

  test("should show empty state when no trashed videos", async ({ page }) => {
    await page.route("**/api/v1/videos/trash", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ videos: [], count: 0 }),
      });
    });

    await page.goto("/trash");
    await expect(page.getByRole("heading", { name: "Sem itens por aqui" })).toBeVisible({ timeout: 10000 });
  });
});
