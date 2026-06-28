import { test, expect } from "@playwright/test";

test.describe("Pricing Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/pricing");
  });

  test("should render pricing page", async ({ page }) => {
    await expect(page.locator("text=Summarize.").first()).toBeVisible();
    await expect(page.locator("text=Voltar para Home")).toBeVisible();
    await expect(page.locator("text=Gratuito").first()).toBeVisible();
    await expect(page.locator("text=Student")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pro", exact: true })).toBeVisible();
  });

  test("should show FAQ section", async ({ page }) => {
    await expect(page.locator("text=Perguntas Frequentes")).toBeVisible();
  });

  test("should show footer", async ({ page }) => {
    await expect(page.locator("text=Todos os direitos reservados")).toBeVisible();
  });
});

test.describe("Privacy Policy Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/privacy");
  });

  test("should render privacy page", async ({ page }) => {
    await expect(page.locator("h1")).toHaveText("POLÍTICA DE PRIVACIDADE");
    await expect(page.locator("text=DISPOSIÇÕES GERAIS")).toBeVisible();
    await expect(page.locator("text=DADOS PESSOAIS COLETADOS")).toBeVisible();
    await expect(page.locator("text=LEI GERAL DE PROTEÇÃO DE DADOS")).toBeVisible();
    await expect(page.locator("text=contato@seudominio.com")).toBeVisible();
  });

  test("should have navigation back", async ({ page }) => {
    await expect(page.locator("text=Voltar")).toBeVisible();
  });
});

test.describe("Terms of Use Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/terms");
  });

  test("should render terms page", async ({ page }) => {
    await expect(page.locator("h1")).toHaveText("TERMOS DE USO");
    await expect(page.locator("text=ACEITAÇÃO DOS TERMOS")).toBeVisible();
    await expect(page.locator("text=DESCRIÇÃO DO SERVIÇO")).toBeVisible();
    await expect(page.getByRole("heading", { name: /PROPRIEDADE INTELECTUAL/i })).toBeVisible();
    await expect(page.locator("text=contato@seudominio.com")).toBeVisible();
  });

  test("should have navigation back", async ({ page }) => {
    await expect(page.locator("text=Voltar")).toBeVisible();
  });
});

test.describe("404 Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/pagina-inexistente");
  });

  test("should render 404 page", async ({ page }) => {
    await expect(page.locator("text=Caminho Desconhecido")).toBeVisible();
    await expect(page.locator("text=Voltar ao Início")).toBeVisible();
    await expect(page.locator("text=Página Anterior")).toBeVisible();
  });

  test("should have navigation to home", async ({ page }) => {
    await page.locator("text=Voltar ao Início").click();
    await expect(page).toHaveURL("/");
  });
});
