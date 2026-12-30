import { expect, test } from 'vitest'
import { formatMoney } from '../src/lib/money'

test.each([
  [0, '$0 USD'],
  [950, '$950 USD'],
  [12400, '$12,400 USD'],
  [1_000_000_000_000, '$1,000,000,000,000 USD'],
])('%d is shown as %s', (value, text) => {
  expect(formatMoney(value)).toBe(text)
})
