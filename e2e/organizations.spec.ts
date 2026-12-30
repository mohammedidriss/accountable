import { dialog, names, timeline } from './helpers/app'
import { expect, test } from './helpers/test'

test('add, find, sort, edit, refresh and delete an organization', async ({ page }) => {
  await page.goto('/organizations')
  await expect(names(page)).toHaveCount(12)

  await page.getByRole('button', { name: 'Add organization' }).click()
  await dialog(page).getByLabel('Name').fill('Zephyr Tools')
  await dialog(page).getByLabel('Industry').fill('Hardware')
  await dialog(page).getByRole('button', { name: 'Add organization' }).click()
  await expect(names(page)).toHaveCount(13)

  await page.getByRole('searchbox').fill('hardw')
  await expect(names(page)).toHaveText(['Zephyr Tools'])
  await page.getByRole('searchbox').fill('')

  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(names(page).first()).toHaveText('Zephyr Tools')
  await page.getByRole('button', { name: 'Open pipeline' }).click()
  await page.getByRole('button', { name: 'Open pipeline' }).click()
  await expect(names(page).first()).toHaveText('Kestrel Logistics')

  await page.getByRole('button', { name: 'Edit Zephyr Tools' }).click()
  await dialog(page).getByLabel('Name').fill('Zephyr Supplies')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog(page)).toBeHidden()
  await page.reload()
  await expect(names(page).filter({ hasText: 'Zephyr Supplies' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete Zephyr Supplies' }).click()
  await expect(dialog(page)).toContainText('It has no contacts or deals.')
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(names(page)).toHaveCount(12)
})

test('deleting an organization keeps its contacts and deals', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Delete Kestrel Logistics' }).click()
  await expect(dialog(page)).toContainText(
    'Its 3 contacts and 5 deals will stay, but will no longer have an organization.',
  )

  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(names(page)).toHaveCount(12)
  await page.getByRole('button', { name: 'Delete Kestrel Logistics' }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(names(page)).toHaveCount(11)

  await page.getByRole('link', { name: 'Contacts' }).click()
  await expect(names(page)).toHaveCount(30)
  await expect(page.getByRole('row', { name: /Elena Vasquez/ })).not.toContainText('Kestrel')
  await page.getByRole('link', { name: 'Deals' }).click()
  await expect(names(page)).toHaveCount(46)
  await expect(page.getByRole('row', { name: /Fleet services/ })).not.toContainText('Kestrel')
})

test('an organization’s page links to its records and adds to them', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByText('Regional carrier').or(page.getByText('kestrel.example')).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kestrel Logistics')

  await expect(timeline(page).first()).toContainText('Moved from Proposal to Negotiation')
  await expect(timeline(page).filter({ hasText: 'Noah Brandt' })).toHaveCount(2)
  await expect(timeline(page).filter({ hasText: 'Route planning pilot' })).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Log activity' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Add contact' }).click()
  await expect(dialog(page).getByLabel('Organization')).toHaveText('Kestrel Logistics')
  await dialog(page).getByLabel('Name').fill('Zoe Park')
  await dialog(page).getByRole('button', { name: 'Add contact' }).click()
  const contacts = page.getByRole('region', { name: 'Contacts' })
  await expect(contacts).toContainText('4 contacts')

  await contacts.getByRole('link', { name: 'Elena Vasquez' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Elena Vasquez')
  await page.goBack()
  await page
    .getByRole('region', { name: 'Deals' })
    .getByRole('link', { name: 'Fleet services' })
    .click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fleet services')
  await page.getByRole('link', { name: 'Kestrel Logistics' }).click()
  await expect(page).toHaveURL(/\/organizations\//)
})

test('deleting from the record’s own page goes back to the list', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('link', { name: 'Hale Partners' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()

  await expect(page).toHaveURL('/organizations')
  await expect(names(page)).toHaveCount(11)
})
