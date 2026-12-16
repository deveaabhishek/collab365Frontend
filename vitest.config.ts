import { defineConfig } from 'vitest/config'
import { resolveApiConfig } from './src/config/api-config.ts'

export default defineConfig({
  define: { __CM365_API_CONFIG__: JSON.stringify(resolveApiConfig('test', {})) },
  test: { environment: 'jsdom', setupFiles: ['./tests/setup.ts'], exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'] },
})
