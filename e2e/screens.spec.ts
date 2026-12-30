import type { Page } from '@playwright/test'
import { names } from './helpers/app'
import { expect, runCommand, test } from './helpers/test'

const SIZES = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
]

/** Save a picture at both sizes in test-results/screens, and check nothing runs off the side. */
async function picture(page: Page, name: string, whole = true) {
  for (const size of SIZES) {
    await page.setViewportSize(size)
    // The charts take half a second to draw themselves.
    await page.waitForTimeout(name === 'dashboard' ? 700 : 100)
    await page.screenshot({
      path: `test-results/screens/${name}-${size.width}.png`,
      fullPage: whole,
    })
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(extra, `${name} at ${size.width}`).toBe(0)
  }
}

const LISTS = {
  organizations: 'Kestrel Logistics',
  contacts: 'Elena Vasquez',
  deals: 'Fleet services',
}

test('every screen, filled', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/')
  await expect(page.locator('.recharts-surface').first()).toBeVisible()
  await picture(page, 'dashboard')
  for (const [list, record] of Object.entries(LISTS)) {
    await page.goto(`/${list}`)
    await expect(names(page).first()).toBeVisible()
    await picture(page, list)
    await page.getByRole('button', { name: /^Add/ }).click()
    await picture(page, `${list}-form`, false)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Import' }).click()
    await picture(page, `${list}-import`, false)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: `Delete ${record}` }).click()
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Delete' })).toBeEnabled()
    await picture(page, `${list}-delete`, false)
    await page.keyboard.press('Escape')
    await page.getByRole('link', { name: record }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(record)
    await picture(page, `${list}-one`)
  }
  await page.goto('/pipeline')
  await expect(page.getByLabel('Fleet services')).toBeVisible()
  await picture(page, 'pipeline')
  await page.goto('/nowhere')
  await picture(page, 'not-found')
})

test('every screen, empty', async ({ page }) => {
  runCommand('clear')
  for (const path of ['', 'organizations', 'contacts', 'deals', 'pipeline']) {
    await page.goto(`/${path}`)
    await expect(page.getByRole('main')).toContainText(
      { '': 'Nothing due', pipeline: 'Open pipeline' }[path] ?? `No ${path} yet`,
    )
    await picture(page, `${path || 'dashboard'}-empty`)
  }
})
