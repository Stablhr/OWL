import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3, // more browsers at once run an 8 GB computer out of memory
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: 'line',
  use: { baseURL: 'http://localhost:4173', timezoneId: 'Asia/Manila', locale: 'en-PH' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: true },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
})
