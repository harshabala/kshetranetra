import { test, expect } from '@playwright/test';

test.describe('Auth flow', () => {
  test('register page renders correctly', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByText('Create your account')).toBeVisible();
    await expect(page.getByPlaceholder('agent@defense.gov')).toBeVisible();
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
  });

  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Sign in to your account')).toBeVisible();
    await expect(page.getByRole('button', { name: /^sign in$/i })).toBeVisible();
  });

  test('war-room redirects to login when unauthenticated', async ({ page }) => {
    await page.goto('/war-room');
    const url = page.url();
    const isLoginPage = url.includes('/login');
    const hasAuthGate =
      (await page.getByText(/sign in|login|authentication|access denied/i).count()) > 0;
    expect(isLoginPage || hasAuthGate).toBe(true);
  });
});