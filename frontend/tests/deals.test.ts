import { expect, test } from 'vitest'
import cases from '../../backend/tests/deal_rule_cases.json'
import { expectedRevenue, isLate } from '../src/lib/deals'
import type { Stage } from '../src/lib/stages'

test.each(cases.late)('late: $name', ({ stage, close_date, late }) => {
  expect(isLate({ stage: stage as Stage, close_date }, cases.today)).toBe(late)
})

test.each(cases.expected_revenue)('expected revenue: $name', ({ deals, expected }) => {
  const rows = deals.map(([value, probability]) => ({ value: value!, probability: probability! }))
  expect(expectedRevenue(rows)).toBe(expected)
})
