import { test, expect } from "@playwright/test";

test.describe("Study Pages (unauthenticated)", () => {
  test("should redirect to landing from /study", async ({ page }) => {
    await page.goto("/study");
    await expect(page.locator("text=Transforme vídeos em")).toBeVisible();
  });

  test("should redirect to landing from /study/fake-id", async ({ page }) => {
    await page.goto("/study/fake-id");
    await expect(page.locator("text=Transforme vídeos em")).toBeVisible();
  });
});

test.describe("Study Pages (authenticated)", () => {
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

  test("should show study list page structure", async ({ page }) => {
    await page.route("**/api/v1/studies", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ studies: [], count: 0 }),
      });
    });

    await page.goto("/study");
    await expect(page.getByRole("heading", { name: "Estudos" })).toBeVisible();
    await expect(page.locator("text=Revise com flashcards")).toBeVisible();
  });

  test("should show empty state for studies", async ({ page }) => {
    await page.route("**/api/v1/studies", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ studies: [], count: 0 }),
      });
    });

    await page.goto("/study");
    await expect(page.locator("text=Nenhum estudo encontrado")).toBeVisible({ timeout: 10000 });
  });

  test("should show study hub page for a video", async ({ page }) => {
    const videoId = "dQw4w9WgXcQ";

    await page.route(`**/api/v1/videos/${videoId}`, async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({
          id: videoId,
          title: "Test Video Title",
          duration: 180,
          summary: "Test summary",
          status: "completed",
          progress: 100,
          created_at: "2026-01-01T00:00:00Z",
        }),
      });
    });

    await page.route(`**/api/v1/videos/${videoId}/study/status`, async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({
          entity_id: videoId,
          status: "completed",
          flashcards_status: "completed",
          quiz_status: "completed",
        }),
      });
    });

    await page.route("**/api/v1/studies", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({
          studies: [
            {
              video_id: videoId,
              title: "Test Video Title",
              duration: 180,
              video_created_at: "2026-01-01T00:00:00Z",
              flashcard_count: 10,
              viewed_cards: 3,
              pending_cards: 7,
              completed: false,
              quiz_count: 1,
              quiz_available: true,
              quiz_last_score: 80,
              quiz_best_score: 90,
              quiz_attempts_count: 2,
            },
          ],
          count: 1,
        }),
      });
    });

    await page.goto(`/study/${videoId}`);
    await expect(page.locator("text=Test Video Title")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=Quiz de Avaliação")).toBeVisible();
    await expect(page.locator("text=Flashcards")).toBeVisible();
    await expect(page.locator("text=Central de Aprendizado Ativo")).toBeVisible();
  });
});
