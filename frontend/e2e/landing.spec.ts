import { test, expect } from "@playwright/test";

test.describe("Landing Page (unauthenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should show landing page when not authenticated", async ({ page }) => {
    await expect(page.locator("text=Summarize.").first()).toBeVisible();
    await expect(page.locator("text=Aprenda em minutos")).toBeVisible();
    await expect(page.locator("text=Criar Meu Plano de Estudo")).toBeVisible();
    await expect(page.locator("text=Já tenho conta")).toBeVisible();
  });

  test("should show value props section", async ({ page }) => {
    await expect(page.getByText("Velocidade", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Scope", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Precisão", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Retenção", { exact: true }).first()).toBeVisible();
  });

  test("should show how it works section", async ({ page }) => {
    await expect(page.getByRole("link", { name: "Como Funciona" })).toBeVisible();
    await expect(page.getByText("Cole o link", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Processamento IA", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Retenção Total", { exact: true }).first()).toBeVisible();
  });

  test("should show features section", async ({ page }) => {
    await expect(page.locator("text=Eficiência Pura")).toBeVisible();
    await expect(page.locator("text=Suporte Universal")).toBeVisible();
  });

  test("should show pricing section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Gratuito" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Student" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pro", exact: true })).toBeVisible();
  });

  test("should show FAQ section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Perguntas Frequentes" })).toBeVisible();
    await expect(page.getByText("Posso cancelar a qualquer momento?")).toBeVisible();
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
    await page.getByRole("button", { name: "Começar Agora" }).click();
    await expect(page).toHaveURL("/register");
  });
});
