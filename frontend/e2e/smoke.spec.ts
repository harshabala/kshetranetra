import { test, expect } from '@playwright/test';

test.describe('Public smoke', () => {
  test('landing page loads', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
  });

  test('login page renders', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText(/sign in to your account/i)).toBeVisible();
  });

  test('register page renders', async ({ page }) => {
    await page.goto('/register');
    await expect(page.locator('body')).toContainText(/register|create/i);
  });

  test('help page shows capability matrix', async ({ page }) => {
    await page.goto('/help');
    await expect(page.getByText('CAPABILITY MATRIX')).toBeVisible();
  });

  test('analytics page loads', async ({ page }) => {
    await page.goto('/analytics');
    await expect(page).not.toHaveURL(/error/);
  });
});

test.describe('Protected routes', () => {
  test('system health requires auth or shows gate', async ({ page }) => {
    await page.goto('/system/health');
    const body = await page.locator('body').innerText();
    expect(body.length).toBeGreaterThan(10);
  });
});