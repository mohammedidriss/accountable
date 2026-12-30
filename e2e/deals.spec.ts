import { choose, dialog, names, pick } from './helpers/app'
import { expect, test } from './helpers/test'

test('add, find, sort, edit, refresh and delete a deal', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await dialog(page).getByLabel('Name').fill('Zinc roofing')
  await pick(page, 'Organization', 'Tern')
  await pick(page, 'Main contact', 'Marcus')
  await choose(page, 'Stage', 'Proposal')
  await dialog(page).getByLabel('Value in USD').fill('$99,500')
  await dialog(page).getByLabel('Close date').fill('2027-02-10')
  await dialog(page).getByRole('button', { name: 'Add deal' }).click()
  await expect(names(page)).toHaveCount(47)

  await page.getByRole('searchbox').fill('zinc')
  await expect(names(page)).toHaveText(['Zinc roofing'])
  const row = page.getByRole('row', { name: /Zinc roofing/ })
  for (const text of [
    'Tern Construction',
    'Marcus Bell',
    'Proposal',
    '$99,500 USD',
    '50%',
    '$49,750 USD',
    '10 Feb 2027',
  ]) {
    await expect(row).toContainText(text)
  }
  await page.getByRole('searchbox').fill('')

  const value = page.getByRole('button', { name: 'Value' })
  await value.click()
  await expect(names(page).first()).toHaveText('Term planning support')
  await value.click()
  await expect(names(page).first()).toHaveText('Zinc roofing')
  await page.getByRole('button', { name: 'Close date' }).click()
  await expect(names(page).last()).toHaveText('Newsroom support plan')

  await page.getByRole('button', { name: 'Edit Zinc roofing' }).click()
  await choose(page, 'Stage', 'Won')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog(page)).toBeHidden()
  await page.reload()
  await expect(row).toContainText('Won')
  await expect(row).toContainText('100%')
  await expect(row).toContainText('29 Dec 2026')

  await page.getByRole('button', { name: 'Delete Zinc roofing' }).click()
  await expect(dialog(page)).toContainText('1 timeline entry will be deleted too.')
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(names(page)).toHaveCount(46)
})

test('late deals stand out in the table and on their page', async ({ page }) => {
  await page.goto('/deals')
  const late = page.getByRole('row').filter({ has: page.getByText('Late', { exact: true }) })
  await expect(late).toHaveCount(3)

  await late.filter({ hasText: 'Plant upgrade phase 2' }).getByRole('link').click()
  await expect(page.getByRole('main').getByText('Late', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Owen Achebe' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Owen Achebe')

  await page.goBack()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await dialog(page).getByLabel('Close date').fill('2027-01-20')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('main').getByText('Late', { exact: true })).toHaveCount(0)
})
