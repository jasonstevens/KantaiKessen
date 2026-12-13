import { defineConfig } from '@playwright/test'

const port = 5183
/** A dev server already running (`E2E_BASE_URL=http://localhost:5174`), used instead of starting one. */
const running = process.env.E2E_BASE_URL
const baseURL = running ?? `http://localhost:${port}`

export default defineConfig({
  testDir: 'e2e',
  // A new war takes about four and a half seconds to set up in the dev server (the routes out of every base, through
  // the harbours' finer land mask), close to the default five a test waits for it.
  expect: { timeout: 10_000 },
  // The forces list is kept open, as "Keep the list open" has it, so a test can always reach it; the test of its folding unpins it.
  // The chart opens on the globe, but most tests click places on the flat chart, so they start there as if it had last
  // been chosen; the globe's tests choose the globe, and the test of a fresh visit starts with nothing remembered.
  use: { baseURL, viewport: { width: 1440, height: 900 }, storageState: { cookies: [], origins: [{ origin: baseURL, localStorage: [{ name: 'kantai-kessen.forces', value: 'pinned' }, { name: 'kantai-kessen.projection', value: 'mercator' }] }] } },
  webServer: running ? undefined : {
    command: `npx vite --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
  },
})
