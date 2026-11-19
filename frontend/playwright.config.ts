import fs from 'fs';
import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3000);
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${port}`;
// Optional: point at an already-installed Chromium when the cached browser
// build does not match this Playwright version (avoids a large download).
const knownChromiumPaths = [
  process.env.PLAYWRIGHT_CHROMIUM_PATH,
  '/Users/harshabalakrishnan/.codeium/windsurf/ws-browser/chromium-1169/chrome-mac/Chromium.app/Contents/MacOS/Chromium',
  `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1223/chrome-mac/Chromium.app/Contents/MacOS/Chromium`,
].filter((p): p is string => Boolean(p && fs.existsSync(p)));

const executablePath = knownChromiumPaths[0] || undefined;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `NEXT_PUBLIC_DEV_GUEST_MODE=false npx next dev --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});