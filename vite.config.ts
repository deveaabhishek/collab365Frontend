import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolveApiConfig } from './src/config/api-config.ts'

export default defineConfig(({ mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    plugins: [react(), tailwindcss()],
    define: isPreview ? {} : {
      __CM365_API_CONFIG__: JSON.stringify(resolveApiConfig(mode, env)),
      __CM365_PREVIEW_DATA__: JSON.stringify(['development', 'staging'].includes(mode) && env.VITE_ENABLE_SAMPLE_WORKSPACE === 'true'),
    },
    server: {
      host: 'localhost',
      port: 3000,
      strictPort: true,
      allowedHosts: ['contamination-version-ceramic-broadcast.trycloudflare.com'],
    },
  }
})
