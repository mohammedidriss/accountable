import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

const apiPort = '8001'
const webPort = '5174'

// Test workers load this file too, so the first load picks the database and the rest reuse it.
process.env.ACCOUNTABLE_DB ??= join(mkdtempSync(join(tmpdir(), 'accountable-e2e-')), 'test.db')

const env = {
  ACCOUNTABLE_DB: process.env.ACCOUNTABLE_DB,
  ACCOUNTABLE_TODAY: '2026-12-29',
  ACCOUNTABLE_API_PORT: apiPort,
  ACCOUNTABLE_WEB_PORT: webPort,
}

export default defineConfig({
  testDir: 'e2e',
  retries: 0,
  // The tests share one database, so they take turns.
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${webPort}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      name: 'backend',
      command: `uv run uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port ${apiPort} --no-access-log`,
      url: `http://127.0.0.1:${apiPort}/api/health`,
      env,
      reuseExistingServer: false,
    },
    {
      name: 'frontend',
      command: 'npm run dev --workspace frontend -- --mode e2e',
      url: `http://127.0.0.1:${webPort}`,
      env,
      reuseExistingServer: false,
    },
  ],
})
