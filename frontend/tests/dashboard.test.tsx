import { screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { Dashboard } from '../src/api/dashboard'
import { DashboardPage } from '../src/features/dashboard/DashboardPage'
import { mockApi, renderApp } from './helpers'

const months = Array.from({ length: 12 }, (_, index) => ({
  month: `2026-${String(index + 1).padStart(2, '0')}`,
  revenue: 0,
  deal_count: 0,
}))
const empty: Dashboard = {
  won_this_month: months[11]!,
  open_value: 0,
  open_deal_count: 0,
  expected_revenue: 0,
  late_deal_count: 0,
  overdue_follow_up_count: 0,
  won_by_month: months,
  funnel: (['new', 'qualified', 'proposal', 'negotiation', 'won'] as const).map((stage) => ({
    stage,
    deal_count: 0,
    value: 0,
    expected_revenue: 0,
    value_reached: 0,
  })),
  follow_ups: [],
  recent_activity: [],
}

test('with no data, every panel says so', async () => {
  mockApi({ 'GET /dashboard': empty })
  renderApp(<DashboardPage />)

  const figure = async (name: string) => screen.findByRole('group', { name })
  expect(await figure('Revenue won this month')).toHaveTextContent('$0 USD0 deals won')
  expect(await figure('Open pipeline')).toHaveTextContent('$0 USD0 open deals')
  expect(await figure('Needs attention')).toHaveTextContent('0 late deals0 overdue follow-ups')

  const panel = (name: string) => screen.getByRole('region', { name })
  expect(panel('Follow-ups')).toHaveTextContent('Nothing due')
  expect(within(panel('Follow-ups')).queryAllByRole('heading', { level: 3 })).toEqual([])
  expect(panel('Revenue won per month')).toHaveTextContent('No deals won in the last 12 months.')
  expect(panel('Deals won per month')).toHaveTextContent('No deals won in the last 12 months.')
  expect(panel('Sales funnel')).toHaveTextContent('No open or won deals to show.')
  expect(panel('Recent activity')).toHaveTextContent('Nothing yet.')
})
