import { defineConfig, devices } from '@playwright/test'

const baseURL = (
  process.env.UI_BASE_URL?.trim() ||
  process.env.BASE_URL?.trim() ||
  'http://localhost:5173'
).replace(/\/+$/, '')

const jsonOutputFile =
  process.env.PLAYWRIGHT_JSON_OUTPUT_FILE?.trim() ||
  'test-results/playwright-report.json'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list'], ['json', { outputFile: jsonOutputFile }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})

