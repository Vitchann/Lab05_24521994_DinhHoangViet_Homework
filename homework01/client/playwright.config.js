import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  outputDir: '.cache/playwright-results',
  workers: 1,
  retries: 0,
  timeout: 45000,
  use: { baseURL: 'http://127.0.0.1:5174', viewport: { width: 1280, height: 900 },
    browserName: 'chromium', channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome', headless: true,
    launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
    trace: 'retain-on-failure' },
  reporter: [['list'], ['html', { outputFolder: '.cache/playwright-report', open: 'never' }]],
  webServer: [
    { command: 'node scripts/e2e-api.mjs', url: 'http://127.0.0.1:3101/api/v2/reels', timeout: 120000, reuseExistingServer: false },
    { command: 'npm run dev -- --port 5174', url: 'http://127.0.0.1:5174',
      env: { API_PROXY_TARGET: 'http://127.0.0.1:3101' }, timeout: 60000, reuseExistingServer: false }
  ]
});
