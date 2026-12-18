import { defineConfig } from '@playwright/test'

const sampleWorkspace = process.env.PLAYWRIGHT_SAMPLE_WORKSPACE === '1'
const port = sampleWorkspace ? 5184 : 5183
const baseURL = `http://localhost:${port}`

export default defineConfig({
  testDir: './tests/e2e',
  workers: 4,
  outputDir: sampleWorkspace ? 'logs/sample-workspace-browser' : 'test-results',
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: `node node_modules/vite/bin/vite.js --port ${port} --strictPort --bypass-lock`,
    url: baseURL,
    reuseExistingServer: false,
    env: {
      VITE_API_BASE_URL: 'http://127.0.0.1:3000',
      VITE_API_VERSION: '/api/v1',
      VITE_ENABLE_SAMPLE_WORKSPACE: sampleWorkspace ? 'true' : 'false',
    },
  },
})
