import { choose, dialog, logActivity, timeline } from './helpers/app'
import { expect, test } from './helpers/test'

test('log, edit, complete and delete an activity on a contact', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('link', { name: 'Noah Brandt' }).click()
  await expect(timeline(page)).toHaveCount(2)

  await logActivity(page, { type: 'Call', text: 'Talked about tires', followUp: '2027-01-04' })
  await expect(timeline(page)).toHaveCount(3)
  const entry = timeline(page).first()
  await expect(entry).toContainText('Talked about tires')
  await expect(entry.getByRole('img', { name: 'Call' })).toBeVisible()
  await expect(entry).toContainText('Follow up 4 Jan 2027, to do')

  await entry.getByRole('checkbox').click()
  await expect(entry).toContainText('done')
  await entry.getByRole('checkbox').click()
  await expect(entry).toContainText('to do')

  await entry.getByRole('button', { name: 'Edit activity' }).click()
  await dialog(page).getByLabel('Description').fill('Talked about winter tires')
  await dialog(page).getByLabel('When it happened').fill('2026-12-01T09:00')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(timeline(page).last()).toContainText('Talked about winter tires')
  await expect(timeline(page).last()).toContainText('1 Dec 2026, 09:00')

  await timeline(page).last().getByRole('button', { name: 'Delete activity' }).click()
  await expect(dialog(page)).toContainText('Its follow-up will be deleted too.')
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(timeline(page)).toHaveCount(2)
})

test('a deal’s activity and stage moves show on its page and its contact’s', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('link', { name: 'Fleet services' }).click()
  await logActivity(page, { type: 'Email', text: 'Sent the contract', followUp: '2026-12-30' })
  await expect(timeline(page).first()).toContainText('Sent the contract')

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await choose(page, 'Stage', 'Won')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(timeline(page).first()).toContainText('Moved from Negotiation to Won')
  await expect(timeline(page).nth(1)).toContainText('Sent the contract')
  await expect(timeline(page).first().getByRole('button')).toHaveCount(0)

  await page.getByRole('link', { name: 'Elena Vasquez' }).click()
  await expect(timeline(page).first()).toContainText('Moved from Negotiation to Won')
  await expect(timeline(page).first().getByRole('link')).toHaveText('Fleet services')
})
