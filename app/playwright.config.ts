import { defineConfig } from '@playwright/test'

// localhost, not 127.0.0.1: Payload only accepts the sign-in cookie on the site address
// (NEXT_PUBLIC_SITE_URL). A fetch from 127.0.0.1 is treated as signed out.
const appURL = process.env.TBI_E2E_BASE_URL || 'http://localhost:3310'
const portfolioURL = process.env.TBI_E2E_PORTFOLIO_URL || 'http://localhost:3311'

function childEnv(extra: Record<string, string>): Record<string, string> {
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries(process.env)) if (value !== undefined) env[key] = value
  return { ...env, ...extra }
}

function server(port: string, portfolio: string) {
  return {
    command: `npx next start -H 127.0.0.1 -p ${port}`,
    url: `http://127.0.0.1:${port}/submit`,
    timeout: 180_000,
    reuseExistingServer: false,
    // The test runner loads TypeScript via NODE_OPTIONS. Next must not inherit that, or `next start` crashes.
    env: childEnv({ PORTFOLIO_MODE: portfolio, HOSTNAME: '127.0.0.1', NODE_OPTIONS: '--no-deprecation' }),
  }
}

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  testMatch: /.*\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  outputDir: 'test-results',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    viewport: { width: 1280, height: 900 },
    userAgent: 'thebigideas-e2e-playwright-bot/1.0',
  },
  webServer: [server('3310', 'false'), server('3311', 'true')],
  projects: [
    { name: 'signed-in', testMatch: /signed-in\.spec\.ts/, use: { baseURL: appURL } },
    { name: 'portfolio', testMatch: /portfolio\.spec\.ts/, use: { baseURL: portfolioURL } },
  ],
})
