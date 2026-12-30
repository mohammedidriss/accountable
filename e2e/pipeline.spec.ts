import type { Page } from '@playwright/test'
import { dialog } from './helpers/app'
import { expect, test } from './helpers/test'

const column = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const cards = (page: Page, name: string) => column(page, name).getByRole('heading', { level: 3 })
const summary = (page: Page) => page.getByRole('region', { name: 'Open deals' })

/** Drag a card with real mouse steps, onto another card or an empty column. */
async function drag(page: Page, name: string, to: { column: string; card?: number }) {
  const card = page.getByRole('main').getByLabel(name, { exact: true })
  const target =
    to.card === undefined
      ? column(page, to.column)
      : column(page, to.column).locator('article').nth(to.card)
  const from = (await card.boundingBox())!
  const goal = (await target.boundingBox())!
  const saved = page.waitForResponse((response) => response.url().includes('/move'))
  await page.mouse.move(from.x + 40, from.y + 12)
  await page.mouse.down()
  await page.mouse.move(from.x + 50, from.y + 20, { steps: 4 })
  await page.mouse.move(goal.x + 50, goal.y + 20, { steps: 15 })
  // The card settles into the gap that opens for it.
  await page.waitForTimeout(250)
  await page.mouse.up()
  return saved
}

test('dragging to another column changes the stage and every total at once', async ({ page }) => {
  await page.goto('/pipeline')
  await expect(summary(page)).toContainText('$359,000 USD')
  await expect(summary(page)).toContainText('Proposal 41%')

  // Hold back the server's answer, to see the board change without it.
  let answer = () => {}
  const held = new Promise<void>((resolve) => (answer = resolve))
  await page.route('**/move', async (route) => {
    await held
    await route.continue()
  })
  const saved = drag(page, 'Fleet services', { column: 'Won', card: 1 })

  await expect(cards(page, 'Won').nth(1)).toHaveText('Fleet services')
  await expect(summary(page)).toContainText('Open pipeline$307,000 USD')
  await expect(summary(page)).toContainText('Open deals11')
  await expect(summary(page)).toContainText('Proposal 48%')
  await expect(column(page, 'Won')).toContainText('31')
  await expect(column(page, 'Won')).toContainText('$512,000 USD')
  await expect(column(page, 'Negotiation')).toContainText('$48,000 USD')
  answer()
  await saved

  await page.reload()
  await expect(cards(page, 'Won').nth(1)).toHaveText('Fleet services')
  await page.getByRole('link', { name: 'Deals' }).click()
  const row = page.getByRole('row', { name: /Fleet services/ })
  await expect(row).toContainText('Won')
  await expect(row).toContainText('100%')
  await expect(row).toContainText('29 Dec 2026')
})

test('a card stays where it is dropped in its own column', async ({ page }) => {
  await page.goto('/pipeline')
  const start = ['Route planning pilot', 'Store audit program', 'Newsroom support plan']
  await expect(cards(page, 'New')).toHaveText(start)

  const top = ['Newsroom support plan', 'Route planning pilot', 'Store audit program']
  await drag(page, 'Newsroom support plan', { column: 'New', card: 0 })
  await expect(cards(page, 'New')).toHaveText(top)
  await page.reload()
  await expect(cards(page, 'New')).toHaveText(top)

  const middle = ['Route planning pilot', 'Newsroom support plan', 'Store audit program']
  await drag(page, 'Newsroom support plan', { column: 'New', card: 1 })
  await expect(cards(page, 'New')).toHaveText(middle)
  await page.reload()
  await expect(cards(page, 'New')).toHaveText(middle)

  const bottom = ['Newsroom support plan', 'Store audit program', 'Route planning pilot']
  await drag(page, 'Route planning pilot', { column: 'New', card: 2 })
  await expect(cards(page, 'New')).toHaveText(bottom)
  await page.reload()
  await expect(cards(page, 'New')).toHaveText(bottom)
})

test('Won shows ten cards, then the rest', async ({ page }) => {
  await page.goto('/pipeline')
  await expect(cards(page, 'Won')).toHaveCount(10)
  await column(page, 'Won').getByRole('button', { name: 'Show 20 more deals' }).click()
  await expect(cards(page, 'Won')).toHaveCount(30)
  await column(page, 'Won').getByRole('button', { name: 'Show fewer deals' }).click()
  await expect(cards(page, 'Won')).toHaveCount(10)
})

test('add a deal straight into a column', async ({ page }) => {
  await page.goto('/pipeline')
  await page.getByRole('button', { name: 'Add a deal in Proposal' }).click()
  await expect(dialog(page).getByLabel('Stage')).toHaveText('Proposal')
  await expect(dialog(page).getByLabel('Probability')).toHaveValue('50')
  await dialog(page).getByLabel('Name').fill('Zinc roofing')
  await dialog(page).getByLabel('Value in USD').fill('1000')
  await dialog(page).getByRole('button', { name: 'Add deal' }).click()

  await expect(cards(page, 'Proposal')).toHaveCount(4)
  await expect(cards(page, 'Proposal').last()).toHaveText('Zinc roofing')
  await expect(summary(page)).toContainText('$360,000 USD')
})

test('late deals stand out, and a card opens its deal', async ({ page }) => {
  await page.goto('/pipeline')
  await expect(page.getByRole('main').getByText('Late', { exact: true })).toHaveCount(3)
  await expect(page.getByLabel('Plant upgrade phase 2')).toContainText('Late')

  await page.getByLabel('Plant upgrade phase 2').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plant upgrade phase 2')
  await page.goBack()
  await page.getByLabel('Fleet services').press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fleet services')
})

test('move a card with the keyboard', async ({ page }) => {
  await page.goto('/pipeline')
  await page.getByLabel('Route planning pilot').focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(200)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(300)
  const saved = page.waitForResponse('**/move')
  await page.keyboard.press('Space')
  await saved

  await expect(cards(page, 'Qualified')).toHaveCount(4)
  await expect(cards(page, 'Qualified').first()).toHaveText('Route planning pilot')
})

test('a move that can’t be saved is undone and says so', async ({ page, problems }) => {
  problems.expected.push(/503/)
  await page.goto('/pipeline')
  await page.route('**/move', (route) =>
    route.fulfill({ status: 503, json: { message: 'Accountable is busy.', fields: {} } }),
  )
  await drag(page, 'Fleet services', { column: 'Won', card: 0 })

  await expect(page.getByRole('alert')).toContainText('The move was not saved, so it was undone.')
  await expect(cards(page, 'Negotiation').first()).toHaveText('Fleet services')
  await expect(summary(page)).toContainText('$359,000 USD')
})
