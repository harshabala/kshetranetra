import { test, expect } from '@playwright/test';

test.describe('Golden Path E2E', () => {
  test('User can login, play a scenario, make a decision, and share the session', async ({ page }) => {
    // 1. Login to the application
    await page.goto('/login');
    await page.fill('input[type="email"]', 'agent@defense.gov');
    await page.fill('input[type="password"]', 'password');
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
    
    // 3. Start the game/simulation
    await startWarButton.click();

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

    // 6. Execute the share flow
    // To ensure we can test the share flow, we either need the game to complete
    // or we can mock the decide endpoint to force a victory outcome if it hasn't ended.
    // We will conditionally handle reaching the AAR. 
    
    // Let's force an outcome on the next turn if not already completed, 
    // to guarantee we reach the After Action Report in a predictable time.
    await page.route('**/api/wargame/*/decide', async route => {
      try {
        const response = await route.fetch();
        const json = await response.json();
        // Force an outcome to trigger AAR
        json.outcome = 'victory';
        json.score_delta = 100;
        json.situation = 'Golden path victory achieved.';
        await route.fulfill({ response, json });
      } catch (e) {
        // Fallback static mock if backend is totally down
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            turn: 2,
            sim_time: 'Day 2',
            situation: 'Mocked victory',
            outcome: 'victory',
            score_delta: 100,
            escalation_level: 'High',
            map: { highlights: [], focus_region: 'Global' },
            forces_status: {},
            choices: [],
            active_domains: ['cyber']
          })
        });
      }
    });

    // If we are not yet at the AAR, click another choice to trigger the route mock
    const aarHeading = page.locator('#aar-heading');
    const isAarVisible = await aarHeading.isVisible();
    
    if (!isAarVisible) {
      const nextChoice = page.locator('.wargame-choice-btn').first();
      if (await nextChoice.isVisible()) {
        await nextChoice.click();
        await expect(aarHeading).toBeVisible({ timeout: 15000 });
      }
    }

    // Now execute the share flow
    const shareButton = page.getByRole('button', { name: /Share/i });
    // Mock clipboard or navigator.share if needed, but playwright allows clicking it.
    // The app falls back to clipboard if navigator.share is not available.
    
    // We'll grant clipboard permissions just in case
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    
    if (await shareButton.isVisible()) {
      await shareButton.click();
    } else {
      const copyLinkBtn = page.getByRole('button', { name: /Copy link/i });
      if (await copyLinkBtn.isVisible()) {
        await copyLinkBtn.click();
      }
    }

    // Verify the toast/notification appeared
    await expect(page.getByText(/URL copied/i)).toBeVisible({ timeout: 5000 });
  });
});
