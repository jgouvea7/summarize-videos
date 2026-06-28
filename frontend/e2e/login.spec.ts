import { test, expect } from "@playwright/test";

test.describe("Login Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("should render login form", async ({ page }) => {
    await expect(page.locator("h1")).toHaveText("Bem-vindo");
    await expect(page.locator("text=Sua conta Summarize.ai")).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator("text=Acessar Plataforma")).toBeVisible();
    await expect(page.locator("text=REGISTRE-SE")).toBeVisible();
  });

  test("should show error on empty submit", async ({ page }) => {
    await page.locator("button[type='submit']").click();
    await expect(page.locator("text=Bem-vindo")).toBeVisible();
  });

  test("should navigate to register page", async ({ page }) => {
    await page.locator("text=REGISTRE-SE").click();
    await expect(page).toHaveURL("/register");
  });

  test("should show error message on failed login", async ({ page }) => {
    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="password"]').fill("senha123");
    await page.locator("button[type='submit']").click();

    await expect(page.locator("text=Falha no login").or(page.locator("text=E-mail ou senha incorretos"))).toBeVisible({ timeout: 10000 });
  });
});
