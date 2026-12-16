import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  workers: 4,
  use: { baseURL: 'http://localhost:5183', channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --port 5183 --strictPort --bypass-lock',
    url: 'http://localhost:5183',
    reuseExistingServer: false,
    env: { VITE_API_BASE_URL: 'http://127.0.0.1:3000', VITE_API_VERSION: '/api/v1' },
  },
})
