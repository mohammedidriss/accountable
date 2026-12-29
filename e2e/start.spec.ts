import { expect, test } from './helpers/test'

const sections = [
  ['Dashboard', '/'],
  ['Organizations', '/organizations'],
  ['Contacts', '/contacts'],
  ['Deals', '/deals'],
  ['Pipeline', '/pipeline'],
] as const

test('opens on the dashboard and visits all five sections', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')

  for (const [name, path] of sections) {
    await page.getByRole('navigation').getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await expect(page).toHaveURL(path)
    await expect(page).toHaveTitle(`${name} | Accountable`)
  }
})

test('each section opens from its own address', async ({ page }) => {
  for (const [name, path] of sections) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  }
})

test('the brand fonts come with the app', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Sales, in one place')).toBeVisible()

  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family)
  })

  expect(loaded.join()).toContain('Instrument Sans')
  expect(loaded.join()).toContain('Instrument Serif')
})

test('the frontend passes API requests to the backend', async ({ request }) => {
  const response = await request.get('/api/health')

  expect(await response.json()).toEqual({ status: 'ok' })
})
