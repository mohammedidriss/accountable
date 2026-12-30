import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { test as base, expect, type Page } from '@playwright/test'

export const TODAY = '2026-12-29'

/** Runs the seed or clear command on a test database, as a person would. */
export function runCommand(command: 'seed' | 'clear', database = process.env.ACCOUNTABLE_DB) {
  if (!database?.startsWith(tmpdir())) {
    throw new Error('The tests may only change a temporary database')
  }
  return execFileSync(
    'uv',
    ['run', '--directory', 'backend', 'python', '-m', 'app.seed', command, '--yes'],
    {
      env: { ...process.env, ACCOUNTABLE_DB: database, ACCOUNTABLE_TODAY: TODAY },
      encoding: 'utf8',
    },
  )
}

/** Set the browser to the tests' date, at the real time of day, like the backend. */
export async function fixDate(page: Page) {
  const now = new Date()
  const [year, month, day] = TODAY.split('-').map(Number)
  now.setFullYear(year!, month! - 1, day!)
  await page.clock.setFixedTime(now)
}

type Fixtures = {
  sampleData: void
  /** What went wrong on the page. Anything not matching `expected` fails the test. */
  problems: { expected: RegExp[] }
}

export const test = base.extend<Fixtures>({
  // Every test starts from the sample data.
  sampleData: [
    async ({}, use) => {
      runCommand('seed')
      await use()
    },
    { auto: true },
  ],

  // Fails any test whose page logs a console error, has a request fail, or reaches for the internet.
  problems: [
    async ({ page, sampleData: _ }, use) => {
      const found: string[] = []
      const expected: RegExp[] = []
      await fixDate(page)
      page.on('console', (message) => {
        if (message.type() === 'error') found.push(`console: ${message.text()}`)
      })
      page.on('pageerror', (error) => found.push(`page error: ${error.message}`))
      page.on('request', (request) => {
        const { protocol, hostname } = new URL(request.url())
        if (protocol.startsWith('http') && hostname !== 'localhost') {
          found.push(`outside request: ${request.url()}`)
        }
      })
      page.on('requestfailed', (request) => {
        // Leaving a page cancels what it was still loading. That is not a failure.
        const reason = request.failure()?.errorText
        if (reason !== 'net::ERR_ABORTED') found.push(`failed: ${request.url()} ${reason}`)
      })
      page.on('response', (response) => {
        if (response.status() >= 400) found.push(`${response.status()}: ${response.url()}`)
      })
      await use({ expected })
      expect(found.filter((line) => !expected.some((pattern) => pattern.test(line)))).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
