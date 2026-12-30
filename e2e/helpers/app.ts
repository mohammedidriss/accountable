import type { Locator, Page } from '@playwright/test'

/** The names in a table, from top to bottom. */
export const names = (page: Page) => page.locator('main tbody tr td:first-child')

export const dialog = (page: Page) => page.getByRole('dialog')

/** Choose from a list such as Stage or Status. */
export async function choose(page: Page, label: string, option: string) {
  await dialog(page).getByLabel(label).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

/** Find and choose a record, such as an organization. */
export async function pick(page: Page, label: string, name: string) {
  await dialog(page).getByLabel(label).click()
  await page
    .getByPlaceholder(/^Search/)
    .last()
    .fill(name)
  await page.getByRole('option', { name }).first().click()
}

export const timeline = (page: Page): Locator =>
  page.getByRole('region', { name: 'Timeline' }).getByRole('listitem')

export async function logActivity(
  page: Page,
  { type, text, followUp }: { type: string; text: string; followUp?: string },
) {
  await page.getByRole('button', { name: 'Log activity' }).click()
  await choose(page, 'Type', type)
  await dialog(page).getByLabel('Description').fill(text)
  if (followUp) await dialog(page).getByLabel('Follow-up date').fill(followUp)
  await dialog(page).getByRole('button', { name: 'Log activity' }).click()
  await dialog(page).waitFor({ state: 'hidden' })
}
