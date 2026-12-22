import { defineConfig, devices } from '@playwright/test';

// Smoke tests against the built site (dist/), served like Cloudflare Pages.
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4400',
    // Locally an existing Chromium can be used instead of a download.
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node scripts/serve-dist.mjs',
    url: 'http://localhost:4400/blog/',
    reuseExistingServer: !process.env.CI,
  },
});
