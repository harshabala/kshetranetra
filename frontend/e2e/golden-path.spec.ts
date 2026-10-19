import { test, expect } from '@playwright/test';

// Needs the full stack (backend, database, LLM game master) and a seeded
// account. Run with: E2E_LIVE_STACK=1 E2E_EMAIL=... E2E_PASSWORD=... npm run test:e2e
const LIVE = process.env.E2E_LIVE_STACK === '1';

test.describe('Golden Path E2E (live stack)', () => {
  test.skip(!LIVE, 'Set E2E_LIVE_STACK=1 to run against a live backend and LLM.');

  test('User can login, play a scenario, make a decision, and share the session', async ({ page }) => {
    // 1. Login to the application
    await page.goto('/login');
    await page.fill('input[type="email"]', process.env.E2E_EMAIL ?? '');
    await page.fill('input[type="password"]', process.env.E2E_PASSWORD ?? '');
    await page.click('button:has-text("Sign in")');

    // Wait for redirect to finish
    await expect(page).not.toHaveURL(/login/);

    // 2. Select a scenario
    // Navigate to the main play interface where scenarios are chosen
    await page.goto('/play');

    // Wait for the scenario selection (WargameHub) and Start button to be ready
    const startWarButton = page.getByRole('button', { name: /Start war/i });
    await expect(startWarButton).toBeVisible({ timeout: 15000 });
    
    // We can explicitly select "Errant Missile" or let the default selection work.
    // The default is usually selected if available.
    
    // 3. Start the game/simulation (capture the new session id for step 6)
    const startResponse = page.waitForResponse(
      (res) => res.url().includes('/api/wargame/start') && res.request().method() === 'POST',
    );
    await startWarButton.click();
    const { session_id: sessionId } = (await (await startResponse).json()) as { session_id: string };
    expect(sessionId).toBeTruthy();

    // The theater should open. Wait for situation panel or tactical map.
    const situationPanel = page.locator('[data-tutorial="situation"]');
    await expect(situationPanel).toBeVisible({ timeout: 30000 });

    // 4. Make a turn decision
    // Wait for decision deck to be ready and have choices
    const firstChoice = page.locator('.wargame-choice-btn').first();
    await expect(firstChoice).toBeVisible({ timeout: 15000 });
    await firstChoice.click();

    // The game should enter the 'resolving' phase.
    // Wait for the resolving overlay to appear, then disappear.
    const resolvingOverlay = page.getByRole('status', { name: /Executing orders/i });
    if (await resolvingOverlay.isVisible()) {
      await expect(resolvingOverlay).toBeHidden({ timeout: 45000 });
    }

    // 5. Verify escalation or consequences are visible
    // After resolution, the escalation meter should be visible
    const escalationMeter = page.locator('[data-tutorial="escalation"]');
    await expect(escalationMeter).toBeVisible();

    // 6. Share the session from its My Wars replay view
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`/my-wars/replay/${sessionId}`);
    await page.getByRole('button', { name: /Share replay|Copy share link/i }).click();
    await expect(page.getByText(/Share link copied/i)).toBeVisible({ timeout: 5000 });
  });
});
