import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? '8100'
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)

export default defineConfig(({ mode }) => ({
  // The end-to-end tests keep their own cache, so they can run while the app is open.
  cacheDir: mode.startsWith('e2e') ? `node_modules/.vite-${mode}` : undefined,
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: webPort,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
  },
}))
