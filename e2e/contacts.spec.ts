import { choose, dialog, names, pick } from './helpers/app'
import { expect, test } from './helpers/test'

test('add, find, sort, edit, refresh and delete a contact', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await dialog(page).getByLabel('Name').fill('Zoe Park')
  await dialog(page).getByLabel('Email').fill('zoe@park.example')
  await pick(page, 'Organization', 'Tern')
  await choose(page, 'Status', 'Qualified')
  await dialog(page).getByRole('button', { name: 'Add contact' }).click()
  await expect(names(page)).toHaveCount(31)

  await page.getByRole('searchbox').fill('park.ex')
  await expect(names(page)).toHaveText(['Zoe Park'])
  await expect(page.getByRole('row', { name: /Zoe/ })).toContainText('Tern Construction')
  await expect(page.getByRole('row', { name: /Zoe/ })).toContainText('Qualified')
  await page.getByRole('searchbox').fill('')

  await page.getByRole('button', { name: 'Status', exact: true }).click()
  await expect(page.locator('main tbody tr').first()).toContainText('Lead')
  await page.getByRole('button', { name: 'Status', exact: true }).click()
  await expect(page.locator('main tbody tr').first()).toContainText('Customer')
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(names(page).first()).toHaveText('Zoe Park')

  await page.getByRole('button', { name: 'Edit Zoe Park' }).click()
  await dialog(page).getByLabel('Job title').fill('Site planner')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog(page)).toBeHidden()
  await page.reload()
  await expect(page.getByRole('row', { name: /Zoe Park/ })).toContainText('Site planner')

  await page.getByRole('button', { name: 'Delete Zoe Park' }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(names(page)).toHaveCount(30)
})

test('filter by each status', async ({ page }) => {
  await page.goto('/contacts')
  for (const [status, count] of [
    ['Lead', 9],
    ['Qualified', 8],
    ['Customer', 13],
  ] as const) {
    await page.getByRole('button', { name: `${status} ${count}` }).click()
    await expect(names(page)).toHaveCount(count)
    await expect(page.locator('main tbody').getByText(status, { exact: true })).toHaveCount(count)
  }
  await page.reload()
  await expect(names(page)).toHaveCount(13)
  await page.getByRole('button', { name: 'All 30' }).click()
  await expect(names(page)).toHaveCount(30)
})

test('open a contact, follow the links, and delete them but not their deals', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('link', { name: 'Elena Vasquez' }).click()
  await page.getByRole('link', { name: 'Kestrel Logistics' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kestrel Logistics')
  await page.goBack()
  await page
    .getByRole('region', { name: 'Deals' })
    .getByRole('link', { name: 'Fleet services' })
    .click()
  await page.getByRole('link', { name: 'Elena Vasquez' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Elena Vasquez')

  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(dialog(page)).toContainText('2 timeline entries, including 1 open follow-up,')
  await expect(dialog(page)).toContainText('5 deals will stay, with no main contact.')
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(names(page)).toHaveCount(29)

  await page.getByRole('link', { name: 'Deals' }).click()
  await expect(names(page)).toHaveCount(46)
  await expect(page.getByRole('row', { name: /Fleet services/ })).not.toContainText('Elena')
})

test('a record that is gone says so', async ({ page, problems }) => {
  problems.expected.push(/404/)
  await page.goto('/contacts/gone')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This contact was not found')
  await page.getByRole('link', { name: 'Go to all contacts' }).click()
  await expect(names(page)).toHaveCount(30)
})
