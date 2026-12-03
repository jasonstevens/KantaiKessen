import { defineConfig } from '@playwright/test'

const port = 5183
/** A dev server already running (`E2E_BASE_URL=http://localhost:5174`), used instead of starting one. */
const running = process.env.E2E_BASE_URL

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: running ?? `http://localhost:${port}`, viewport: { width: 1440, height: 900 } },
  webServer: running ? undefined : {
    command: `npx vite --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
  },
})
