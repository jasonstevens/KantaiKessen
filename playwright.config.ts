import { defineConfig } from '@playwright/test'

const port = 5183
/** A dev server already running (`E2E_BASE_URL=http://localhost:5174`), used instead of starting one. */
const running = process.env.E2E_BASE_URL
const baseURL = running ?? `http://localhost:${port}`

export default defineConfig({
  testDir: 'e2e',
  // The forces list is kept open, as "Keep the list open" has it, so a test can always reach it; the test of its folding unpins it.
  use: { baseURL, viewport: { width: 1440, height: 900 }, storageState: { cookies: [], origins: [{ origin: baseURL, localStorage: [{ name: 'kantai-kessen.forces', value: 'pinned' }] }] } },
  webServer: running ? undefined : {
    command: `npx vite --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
  },
})
