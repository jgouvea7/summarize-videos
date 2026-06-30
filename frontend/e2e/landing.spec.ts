import { test, expect } from "@playwright/test";

test.describe("Landing Page (unauthenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should show landing page when not authenticated", async ({ page }) => {
    await expect(page.locator("text=Grimoire").first()).toBeVisible();
    await expect(page.locator("text=Transforme vídeos em")).toBeVisible();
    await expect(page.locator("text=Começar Agora").first()).toBeVisible();
    await expect(page.locator("text=Ver como funciona")).toBeVisible();
  });

  test("should show stats section", async ({ page }) => {
    await expect(page.getByText("vídeos processados", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("usuários ativos", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("satisfação", { exact: true }).first()).toBeVisible();
  });

  test("should show how it works section", async ({ page }) => {
    await expect(page.getByRole("link", { name: "Como Funciona" })).toBeVisible();
    await expect(page.getByText("Cole o link", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("IA processa", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Estude e aprenda", { exact: true }).first()).toBeVisible();
  });

  test("should show features section", async ({ page }) => {
    await expect(page.locator("text=Resumo Automático")).toBeVisible();
    await expect(page.locator("text=Cards Inteligentes")).toBeVisible();
  });

  test("should show footer", async ({ page }) => {
    await expect(page.locator("text=Todos os direitos reservados")).toBeVisible();
  });

  test("should navigate to login page", async ({ page }) => {
    await page.getByRole("link", { name: "Entrar" }).scrollIntoViewIfNeeded();
    await page.getByRole("link", { name: "Entrar" }).click();
    await expect(page).toHaveURL("/login");
  });

  test("should navigate to register page", async ({ page }) => {
    await page.getByRole("button", { name: "Começar Agora" }).first().click();
    await expect(page).toHaveURL("/register");
  });
});
