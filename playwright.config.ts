// End-to-end tests: a real browser clicks through the local site, backed by
// the local database (npm run db:start). Run with npm run e2e.
// Files end in .e2e.ts so the unit test runner leaves them alone.
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 60_000,
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://localhost:5173',
  },
  // Starts the local site, or uses the one already running.
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
})
