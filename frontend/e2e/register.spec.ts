import { test, expect } from "@playwright/test";

test.describe("Register Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/register");
  });

  test("should render register form", async ({ page }) => {
    await expect(page.locator("h1")).toHaveText("Criar Conta");
    await expect(page.locator("text=Sua jornada começa aqui")).toBeVisible();
    await expect(page.locator('input[type="text"]')).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(2);
    await expect(page.locator("text=Criar Minha Conta")).toBeVisible();
    await expect(page.locator("text=FAZER LOGIN")).toBeVisible();
  });

  test("should require terms acceptance", async ({ page }) => {
    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="text"]').first().fill("Teste Usuario");
    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill("abc123");
    await passwordInputs.nth(1).fill("abc123");
    await expect(page.getByRole("button", { name: /Criar Minha Conta/i })).toBeDisabled();
  });

  test("should validate password match", async ({ page }) => {
    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="text"]').first().fill("Teste Usuario");
    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill("abc123");
    await passwordInputs.nth(1).fill("diferente");
    await page.getByRole("checkbox").check();
    await page.locator("text=Criar Minha Conta").click();
    await expect(page.locator("text=As senhas não coincidem")).toBeVisible();
  });

  test("should validate password length", async ({ page }) => {
    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="text"]').first().fill("Teste Usuario");
    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill("ab");
    await passwordInputs.nth(1).fill("ab");
    await page.getByRole("checkbox").check();
    await page.locator("text=Criar Minha Conta").click();
    await expect(page.locator("text=A senha deve ter no mínimo 6 caracteres")).toBeVisible();
  });

  test("should validate alphanumeric password", async ({ page }) => {
    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="text"]').first().fill("Teste Usuario");
    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill("abc@123");
    await passwordInputs.nth(1).fill("abc@123");
    await page.getByRole("checkbox").check();
    await page.locator("text=Criar Minha Conta").click();
    await expect(page.locator("text=A senha deve conter apenas letras e números")).toBeVisible();
  });

  test("should show loading on submit", async ({ page }) => {
    let apiCalled = false;
    await page.route("**/api/v1/auth/register", async (route) => {
      apiCalled = true;
      await route.fulfill({ status: 200, body: JSON.stringify({ id: 1 }) });
    });

    await page.locator('input[type="email"]').fill("teste@teste.com");
    await page.locator('input[type="text"]').first().fill("Teste Usuario");
    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill("abc123");
    await passwordInputs.nth(1).fill("abc123");
    await page.getByRole("checkbox").check();
    await page.locator("text=Criar Minha Conta").click();

    await expect(page.locator(".animate-spin")).toBeVisible({ timeout: 5000 });
    expect(apiCalled).toBeTruthy();
  });

  test("should navigate to login page", async ({ page }) => {
    await page.locator("text=FAZER LOGIN").click();
    await expect(page).toHaveURL("/login");
  });
});
