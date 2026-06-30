import { test, expect } from "@playwright/test";

test.describe("Configuration Page (unauthenticated)", () => {
  test("should redirect to landing", async ({ page }) => {
    await page.goto("/configuration");
    await expect(page.locator("text=Transforme vídeos em")).toBeVisible();
  });
});

test.describe("Configuration Page (authenticated)", () => {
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

    await page.route("**/api/v1/auth/me/preferences", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          body: JSON.stringify({ email_notifications: true, auto_flashcards: false }),
        });
      } else {
        await route.fulfill({ status: 200 });
      }
    });

    await page.goto("/login");
    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="password"]').fill("senha123");
    await page.locator("button[type='submit']").click();
    await page.waitForURL("/");
  });

  test("should render configuration page with sections", async ({ page }) => {
    await page.goto("/configuration");
    await expect(page.getByRole("heading", { name: "Configurações" })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("button", { name: "Perfil" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Segurança" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Preferências" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Aplicativo" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Dados & Privacidade" })).toBeVisible();
  });

  test("should show profile section by default", async ({ page }) => {
    await page.goto("/configuration");
    await expect(page.getByRole("heading", { name: "Teste Usuario" })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("teste@teste.com").first()).toBeVisible({ timeout: 10000 });
  });

  test("should navigate to security section", async ({ page }) => {
    await page.goto("/configuration");
    await page.getByRole("button", { name: "Segurança" }).click();
    await expect(page.getByRole("heading", { name: "Alterar senha" })).toBeVisible();
    await expect(page.getByText("2FA")).toBeVisible();
  });
});
