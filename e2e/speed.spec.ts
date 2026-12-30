import type { APIRequestContext } from '@playwright/test'
import { names } from './helpers/app'
import { expect, test } from './helpers/test'

const COUNT = 500
const LISTS = {
  organizations: ['name,website,industry,notes', (n: number) => `Firm ${n},f${n}.example,Tools,`],
  contacts: [
    'name,email,phone,job_title,organization,status',
    (n: number) => `Person ${n},p${n}@firm.example,,Buyer,Firm ${n},lead`,
  ],
  deals: [
    'name,organization,contact_email,stage,value,probability,close_date',
    (n: number) => `Sale ${n},Firm ${n},p${n}@firm.example,won,${n},,2026-11-01`,
  ],
} as const

async function importRows(request: APIRequestContext, list: keyof typeof LISTS) {
  const [headings, row] = LISTS[list]
  const text = [headings, ...Array.from({ length: COUNT }, (_, n) => row(n + 1))].join('\n')
  const file = { name: 'many.csv', mimeType: 'text/csv', buffer: Buffer.from(text) }
  const preview = await request.post(`/api/import/${list}/preview`, { multipart: { file } })
  const { fingerprint } = await preview.json()
  const saved = await request.post(`/api/import/${list}`, { multipart: { file, fingerprint } })
  expect(saved.ok()).toBe(true)
}

test('with 500 more of each, lists open within a second and respond at once', async ({
  page,
  request,
}) => {
  for (const list of ['organizations', 'contacts', 'deals'] as const)
    await importRows(request, list)
  await page.goto('/deals') // the first visit prepares the page's code

  const timed = async (what: string, limit: number, action: () => Promise<unknown>) => {
    const start = performance.now()
    await action()
    const took = Math.round(performance.now() - start)
    console.log(`  ${what}: ${took} ms`)
    expect(took, what).toBeLessThan(limit)
  }

  for (const [list, total, found] of [
    ['organizations', 512, 'Firm 499'],
    ['contacts', 530, 'Person 499'],
    ['deals', 546, 'Sale 499'],
  ] as const) {
    const rows = names(page)
    await timed(`${list} opens`, 1000, async () => {
      await page.goto(`/${list}`)
      await rows.nth(total - 1).waitFor({ state: 'attached' })
    })
    await timed(`${list} sorts`, 500, async () => {
      await page.getByRole('button', { name: 'Name', exact: true }).click()
      await page.locator('th[aria-sort=ascending]').waitFor()
    })
    await timed(`${list} searches`, 500, async () => {
      await page.getByRole('searchbox').fill('499')
      await rows.nth(1).waitFor({ state: 'detached' })
    })
    await expect(rows).toHaveText([found])
  }
})
