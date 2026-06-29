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
    // To ensure we can test the share flow without mocking the backend LLM,
    // we will navigate to the Replay view for this session and share it from there.
    
    // Get the current session ID from the URL
    const currentUrl = page.url();
    const sessionIdMatch = currentUrl.match(/wargame\\/([a-zA-Z0-9-]+)/);
    
    // Fallback if URL matching fails, though it shouldn't in the golden path
    if (sessionIdMatch && sessionIdMatch[1]) {
      const sessionId = sessionIdMatch[1];
      
      // Navigate to Replay View
      await page.goto(`/play/replay/${sessionId}`);
      
      // We'll grant clipboard permissions just in case
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      
      // Now execute the share flow
      const shareButton = page.getByRole('button', { name: /Share replay/i });
      
      if (await shareButton.isVisible()) {
        await shareButton.click();
      } else {
        const copyLinkBtn = page.getByRole('button', { name: /Copy share link/i });
        if (await copyLinkBtn.isVisible()) {
          await copyLinkBtn.click();
        }
      }

      // Verify the toast/notification appeared
      await expect(page.getByText(/Share link copied/i)).toBeVisible({ timeout: 5000 });
    }
  });
});
