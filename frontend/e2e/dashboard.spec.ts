import { test, expect } from "@playwright/test";

test.describe("Dashboard (unauthenticated)", () => {
  test("should redirect to landing when not authenticated", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("text=Aprenda em minutos")).toBeVisible();
  });
});

test.describe("Dashboard (authenticated)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");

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

    await page.route("**/api/v1/users/stats", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({
          total_videos: 5,
          total_duration: 7200,
          total_time_saved: 5400,
          activity: [
            { date: "2026-06-21", count: 2 },
            { date: "2026-06-22", count: 0 },
            { date: "2026-06-23", count: 1 },
            { date: "2026-06-24", count: 3 },
            { date: "2026-06-25", count: 0 },
            { date: "2026-06-26", count: 4 },
            { date: "2026-06-27", count: 1 },
          ],
          current_week_total: 11,
          previous_week_total: 8,
          week_growth_pct: 37.5,
          weekly_goal: 12,
          weekly_progress_pct: 91.67,
        }),
      });
    });

    await page.route("**/api/v1/videos", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ videos: [], count: 0 }),
      });
    });

    await page.route("**/api/v1/studies", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ studies: [], count: 0 }),
      });
    });

    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="password"]').fill("senha123");
    await page.locator("button[type='submit']").click();
    await page.waitForURL("/");
  });

  test("should show dashboard with user greeting", async ({ page }) => {
    await expect(page.locator("text=Olá, Teste")).toBeVisible();
    await expect(page.locator("text=Seu hub de inteligência visual está pronto.")).toBeVisible();
  });

  test("should show stats cards", async ({ page }) => {
    await expect(page.locator("text=Vídeos processados")).toBeVisible();
    await expect(page.locator("text=Tempo economizado")).toBeVisible();
    await expect(page.locator("text=Conteúdo analisado")).toBeVisible();
  });

  test("should show weekly activity section", async ({ page }) => {
    await expect(page.locator("text=Atividade Semanal")).toBeVisible();
    await expect(page.getByText("dias", { exact: false }).first()).toBeVisible();
  });

  test("should show summarize input form", async ({ page }) => {
    await expect(page.locator("text=O que vamos resumir agora?")).toBeVisible();
    await expect(page.locator('input[type="text"]')).toBeVisible();
    await expect(page.locator("text=Analisar")).toBeVisible();
  });

  test("should show expert tips", async ({ page }) => {
    await expect(page.locator("text=Dicas de Especialista")).toBeVisible();
    await expect(page.locator("text=Foco na Densidade")).toBeVisible();
    await expect(page.locator("text=Ação Imediata")).toBeVisible();
    await expect(page.locator("text=Ciclos de Revisão")).toBeVisible();
  });

  test("should show sidebar navigation", async ({ page }) => {
    await expect(page.locator("text=Painel")).toBeVisible();
    await expect(page.locator("text=Meus Resumos")).toBeVisible();
    await expect(page.locator("text=Estudos")).toBeVisible();
    await expect(page.locator("text=Lixeira")).toBeVisible();
  });
});
