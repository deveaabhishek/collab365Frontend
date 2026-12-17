import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolveApiConfig } from './src/config/api-config.ts'

export default defineConfig(({ mode, isPreview }) => ({
  plugins: [react(), tailwindcss()],
  define: isPreview ? {} : {
    __CM365_API_CONFIG__: JSON.stringify(resolveApiConfig(mode, loadEnv(mode, process.cwd()))),
  },
  server: {
    host: 'localhost',
    port: 3000,
    strictPort: true,
    allowedHosts: ['contamination-version-ceramic-broadcast.trycloudflare.com'],
  },
}))
