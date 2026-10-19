import { test, expect } from '@playwright/test';

// Live-stack golden path: real backend, real database and a configured LLM
// provider. It is opt-in because it cannot run against the frontend alone.
//
//   E2E_LIVE_STACK=1 E2E_EMAIL=you@example.com E2E_PASSWORD=... npx playwright test e2e/golden-path.spec.ts
//
// The deterministic, fully mocked equivalent is curated-india-china.spec.ts.
const LIVE = process.env.E2E_LIVE_STACK === '1';
const EMAIL = process.env.E2E_EMAIL ?? '';
const PASSWORD = process.env.E2E_PASSWORD ?? '';

test.describe('Golden Path E2E (live stack)', () => {
  test.skip(!LIVE, 'Set E2E_LIVE_STACK=1 with a running backend and LLM provider');

  test('User can login, play a scenario, make a decision, and share the session', async ({ page }) => {
    test.setTimeout(180_000);
    expect(EMAIL, 'E2E_EMAIL is required for the live golden path').not.toBe('');
    expect(PASSWORD, 'E2E_PASSWORD is required for the live golden path').not.toBe('');

    // 1. Login
    await page.goto('/login');
    await page.getByLabel('Email').fill(EMAIL);
    await page.locator('input[type="password"]').fill(PASSWORD);
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).not.toHaveURL(/\/login/);

    // 2. Start the canonical scenario and capture the session id from the API.
    await page.goto('/play?preset=errant-missile');
    const startWarButton = page.getByRole('button', { name: /^start war$/i });
    await expect(startWarButton).toBeVisible({ timeout: 15_000 });
    const startResponse = page.waitForResponse(
      (res) => res.url().includes('/api/wargame/start') && res.request().method() === 'POST',
    );
    await startWarButton.click();
    const started = await startResponse;
    expect(started.ok()).toBe(true);
    const { session_id: sessionId } = (await started.json()) as { session_id: string };
    expect(sessionId).toBeTruthy();

    // 3. The theater opens with a situation panel.
    await expect(page.locator('[data-tutorial="situation"]')).toBeVisible({ timeout: 60_000 });

    // 4. Make a decision and wait for the resolution to finish.
    const firstChoice = page.locator('.wargame-choice-btn').first();
    await expect(firstChoice).toBeVisible({ timeout: 30_000 });
    await firstChoice.click();
    await expect(page.locator('[data-tutorial="escalation"]')).toBeVisible({ timeout: 90_000 });

    // 5. Share from the replay view.
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`/my-wars/replay/${sessionId}`);
    await page.getByRole('button', { name: /share replay|copy share link/i }).click();
    await expect(page.getByText(/share link copied/i)).toBeVisible({ timeout: 10_000 });
  });
});
