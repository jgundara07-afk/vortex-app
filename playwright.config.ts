import { defineConfig } from '@playwright/test';

/**
 * Headless end-to-end suite for VORTEX.
 * Runs against the Vite dev server on port 3000; starts one if none is running.
 * Three engines: Chromium, Firefox and WebKit.
 *
 * One command, from the repo root: `npm run test:e2e`
 * One engine only: `npm run test:e2e:chromium` (or `:firefox`, `:webkit`).
 * See scripts/run-e2e.sh for the sandbox library shim.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  actionTimeout: 15_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:3000',
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: {
          args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
        },
      },
    },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
