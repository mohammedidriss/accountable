import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { dialog, names, timeline } from './helpers/app'
import { expect, test } from './helpers/test'

async function download(page: Page, press: () => Promise<void>) {
  const [file] = await Promise.all([page.waitForEvent('download'), press()])
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') }
}

/** Open the import dialog, take the template, add rows to it and choose the file. */
async function fillTemplate(page: Page, resource: string, rows: string[]) {
  await page.goto(`/${resource}`)
  await page.getByRole('button', { name: 'Import' }).click()
  const template = await download(page, () =>
    dialog(page).getByRole('link', { name: 'Download template' }).click(),
  )
  expect(template.name).toBe(`${resource}-template.csv`)
  await choose(page, template.text + rows.join('\r\n'))
}

const choose = (page: Page, text: string) =>
  dialog(page)
    .getByLabel('CSV file')
    .setInputFiles({ name: 'mine.csv', mimeType: 'text/csv', buffer: Buffer.from(text) })

const tiles = (page: Page) => dialog(page).getByRole('list', { name: 'Rows' }).getByRole('listitem')
const press = (page: Page, name: string) => dialog(page).getByRole('button', { name }).click()
const row = (page: Page, text: RegExp) => dialog(page).getByRole('row', { name: text })
const listed = (page: Page, name: string) =>
  page.getByRole('main').getByRole('row').filter({ hasText: name })

/** Import, check the result matches the preview, and return the skipped rows. */
async function importAndGetSkipped(page: Page, button: string, counts: number[]) {
  const [add, update, unchanged, skipped] = counts
  await expect(tiles(page)).toHaveText([
    `${add}to add`,
    `${update}to update`,
    `${unchanged}unchanged`,
    `${skipped}skipped`,
  ])
  await press(page, button)
  await expect(tiles(page)).toHaveText([
    `${add}added`,
    `${update}updated`,
    `${unchanged}unchanged`,
    `${skipped}skipped`,
  ])
  const file = await download(page, () => press(page, 'Download skipped rows'))
  await press(page, 'Done')
  return file.text
}

async function importFixed(page: Page, text: string, button: string) {
  await page.getByRole('button', { name: 'Import' }).click()
  await choose(page, text)
  await expect(tiles(page).last()).toHaveText('0skipped')
  await press(page, button)
  await press(page, 'Done')
}

test('organizations', async ({ page }) => {
  await fillTemplate(page, 'organizations', [
    'Zeta Tools,zeta.example,Hardware,',
    'hale partners,,Law,',
    ',nobody.example,,',
  ])
  await expect(row(page, /^4 Skipped/)).toContainText('Fill this in.')
  await expect(row(page, /^3 Update/)).toContainText('to Law')

  const skipped = await importAndGetSkipped(page, 'Import 2 organizations', [1, 1, 0, 1])
  await expect(names(page)).toHaveCount(13)
  await expect(listed(page, 'hale partners')).toContainText('Law')

  await importFixed(page, skipped.replace(',nobody', 'Nobody,nobody'), 'Import 1 organization')
  await expect(names(page)).toHaveCount(14)
  await expect(listed(page, 'Nobody')).toContainText('nobody.example')
})

test('contacts', async ({ page }) => {
  await fillTemplate(page, 'contacts', [
    'Zoe Park,zoe@zeta.example,,Buyer,Zeta Tools,qualified',
    ',ELENA.VASQUEZ@mail.example,,Managing director,,',
    'Yan Li,yan@,,,Unused Ltd,boss',
  ])
  await expect(dialog(page)).toContainText('1 new organization will be created: Zeta Tools')
  await expect(row(page, /^4 Skipped/)).toContainText('Enter a full email address')
  await expect(row(page, /^4 Skipped/)).toContainText('Choose lead, qualified or customer.')
  await expect(row(page, /^3 Update/)).toContainText('Operations director to Managing director')

  const skipped = await importAndGetSkipped(page, 'Import 2 contacts', [1, 1, 0, 1])
  await expect(names(page)).toHaveCount(31)
  await expect(listed(page, 'Zoe Park')).toContainText('Zeta Tools')
  await expect(listed(page, 'Elena Vasquez')).toContainText('Managing director')
  await expect(listed(page, 'Elena Vasquez')).toContainText('Kestrel Logistics')

  const fixed = skipped.replace('yan@', 'yan@li.example').replace('boss', 'customer')
  await importFixed(page, fixed, 'Import 1 contact')
  await expect(listed(page, 'Yan Li')).toContainText('Customer')
  await page.getByRole('link', { name: 'Organizations' }).click()
  await expect(names(page)).toHaveCount(14)
})

test('deals', async ({ page }) => {
  await fillTemplate(page, 'deals', [
    'Zinc roofing,Tern Construction,,proposal,"$99,500.50",,3/12/2027',
    'Fleet services,Kestrel Logistics,,won,,,',
    'Route planning pilot,Kestrel Logistics,,new,18000,,',
    'Copper piping,,,new,100,,25/12/2026',
  ])
  await expect(row(page, /^2 Add/)).toContainText('$99,501 USD')
  await expect(row(page, /^2 Add/)).toContainText('12 Mar 2027')
  await expect(row(page, /^3 Update/)).toContainText('Negotiation to Won')
  await expect(row(page, /^3 Update/)).toContainText('75% to 100%')
  await expect(row(page, /^5 Skipped/)).toContainText('the month comes first')
  await expect(dialog(page).getByRole('row').nth(1)).toContainText('Skipped')

  const skipped = await importAndGetSkipped(page, 'Import 2 deals', [1, 1, 1, 1])
  await expect(names(page)).toHaveCount(47)
  await expect(listed(page, 'Zinc roofing')).toContainText('$99,501 USD')
  await expect(listed(page, 'Zinc roofing')).toContainText('12 Mar 2027')

  await importFixed(page, skipped.replace('25/12/2026', '12/25/2026'), 'Import 1 deal')
  await expect(listed(page, 'Copper piping')).toContainText('25 Dec 2026')

  await page.getByRole('link', { name: 'Fleet services' }).click()
  await expect(timeline(page).first()).toContainText('Moved from Negotiation to Won')
})
