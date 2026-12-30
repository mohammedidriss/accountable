import type { Page } from '@playwright/test'
import { choose, dialog, logActivity } from './helpers/app'
import { expect, test, TODAY } from './helpers/test'

type Deal = { stage: string; value: number; probability: number; close_date: string | null }

const usd = (value: number) => `$${value.toLocaleString('en-US')} USD`
const total = (deals: Deal[]) => deals.reduce((sum, deal) => sum + deal.value, 0)
const figure = (page: Page, name: string) => page.getByRole('group', { name })
const panel = (page: Page, name: string) => page.getByRole('region', { name })

test('every figure matches the lists', async ({ page, request }) => {
  const deals: Deal[] = await (await request.get('/api/deals')).json()
  const stages = ['new', 'qualified', 'proposal', 'negotiation', 'won']
  const open = deals.filter((deal) => stages.slice(0, 4).includes(deal.stage))
  const wonIn = (month: string) =>
    deals.filter((deal) => deal.stage === 'won' && deal.close_date?.startsWith(month))
  const expected = Math.round(open.reduce((sum, d) => sum + d.value * d.probability, 0) / 100)
  const late = open.filter((deal) => deal.close_date && deal.close_date < TODAY)

  await page.goto('/')
  await expect(figure(page, 'Revenue won this month')).toContainText(usd(total(wonIn('2026-12'))))
  await expect(figure(page, 'Revenue won this month')).toContainText('4 deals won')
  await expect(figure(page, 'Open pipeline')).toContainText(usd(total(open)))
  await expect(figure(page, 'Expected revenue')).toContainText(usd(expected))
  await expect(figure(page, 'Needs attention')).toContainText(`${late.length} late deals`)
  await expect(figure(page, 'Needs attention')).toContainText('4 overdue follow-ups')

  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
  const inMonth = months.map((name, index) => ({
    label: `${name} 2026`,
    won: wonIn(`2026-${String(index + 1).padStart(2, '0')}`),
  }))
  const lines = (name: string) => panel(page, name).locator('ul.sr-only li')
  await expect(lines('Revenue won per month')).toHaveText(
    inMonth.map(({ label, won }) => `${label}: ${usd(total(won))}`),
  )
  await expect(lines('Deals won per month')).toHaveText(
    inMonth.map(({ label, won }) => `${label}: ${won.length} deal${won.length === 1 ? '' : 's'}`),
  )
  await expect(panel(page, 'Revenue won per month').locator('.recharts-area-dot')).toHaveCount(12)
  await expect(panel(page, 'Deals won per month').locator('.recharts-bar-rectangle')).toHaveCount(
    12,
  )

  const reaching = stages.map((_, place) =>
    usd(total(deals.filter((deal) => stages.slice(place).includes(deal.stage)))),
  )
  const funnel = page.getByRole('list', { name: 'Value reaching each stage' })
  await expect(funnel.locator('.figure')).toHaveText(reaching)

  await expect(panel(page, 'Follow-ups').getByRole('checkbox')).toHaveCount(14)
  await expect(panel(page, 'Overdue').getByRole('checkbox')).toHaveCount(4)
  await expect(panel(page, 'Recent activity').getByRole('listitem')).toHaveCount(10)
})

test('winning a deal changes the revenue, the charts and the funnel', async ({ page }) => {
  await page.goto('/')
  await expect(figure(page, 'Revenue won this month')).toContainText('$82,000 USD')
  await expect(panel(page, 'Revenue won per month')).toContainText('Dec 2026: $82,000 USD')

  await page.getByRole('link', { name: 'Deals', exact: true }).click()
  await page.getByRole('button', { name: 'Edit Fleet services' }).click()
  await choose(page, 'Stage', 'Won')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog(page)).toBeHidden()
  await page.getByRole('link', { name: 'Dashboard' }).click()

  await expect(figure(page, 'Revenue won this month')).toContainText('$134,000 USD')
  await expect(figure(page, 'Open pipeline')).toContainText('$307,000 USD')
  await expect(panel(page, 'Revenue won per month')).toContainText('Dec 2026: $134,000 USD')
  await expect(panel(page, 'Deals won per month')).toContainText('Dec 2026: 5 deals')
  const funnel = page.getByRole('list', { name: 'Value reaching each stage' })
  await expect(funnel.getByRole('listitem').last()).toContainText('$512,000 USD')
  const newest = panel(page, 'Recent activity').getByRole('listitem').first()
  await expect(newest).toContainText('Moved from Negotiation to Won')
  await newest.getByRole('link').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fleet services')
})

test('a new follow-up shows in its week and can be ticked off', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('link', { name: 'Noah Brandt' }).click()
  await logActivity(page, { type: 'Call', text: 'Ring about tires', followUp: '2027-01-05' })
  await page.getByRole('link', { name: 'Dashboard' }).click()

  const nextWeek = panel(page, 'Next week')
  await expect(nextWeek).toContainText('Ring about tires')
  await expect(nextWeek.getByRole('checkbox')).toHaveCount(6)
  await nextWeek.getByRole('checkbox', { name: /Ring about tires/ }).click()
  await expect(nextWeek).not.toContainText('Ring about tires')
  await expect(nextWeek.getByRole('checkbox')).toHaveCount(5)

  await panel(page, 'Overdue').getByRole('checkbox').first().click()
  await expect(figure(page, 'Needs attention')).toContainText('3 overdue follow-ups')

  await panel(page, 'Recent activity').getByRole('link', { name: 'Noah Brandt' }).click()
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('5 Jan 2027, done')
})
