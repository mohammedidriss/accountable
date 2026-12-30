import { expect, test } from 'vitest'
import type { Deal } from '../src/api/types'
import { dropIndex, inColumn, moveDeal, openShares } from '../src/lib/board'
import { expectedRevenue, totalValue } from '../src/lib/deals'
import type { Stage } from '../src/lib/stages'
import { deal } from './helpers'

const TODAY = '2026-12-29'
const at = (stage: Stage, names: string, value = 100) =>
  [...names].map((name, position) => deal({ name, stage, position, value }))
const order = (deals: Deal[], stage: Stage) =>
  inColumn(deals, stage)
    .map((card) => card.name)
    .join('')

test.each([
  ['C', 0, 'CAB'],
  ['A', 1, 'BAC'],
  ['A', 2, 'BCA'],
  ['B', 1, 'ABC'],
])('%s to place %d in its own column', (id, index, expected) => {
  const moved = moveDeal(at('new', 'ABC'), { id, stage: 'new', index }, TODAY)

  expect(order(moved, 'new')).toBe(expected)
  expect(inColumn(moved, 'new').map((card) => card.position)).toEqual([0, 1, 2])
})

test('to another column, the stage sets the probability, and closing sets the date', () => {
  const start = [...at('new', 'ABC'), ...at('won', 'XY')]

  const moved = moveDeal(start, { id: 'B', stage: 'won', index: 1 }, TODAY)

  expect([order(moved, 'new'), order(moved, 'won')]).toEqual(['AC', 'XBY'])
  expect(inColumn(moved, 'new').map((card) => card.position)).toEqual([0, 1])
  expect(moved.find((card) => card.id === 'B')).toMatchObject({
    probability: 100,
    close_date: TODAY,
  })
  const back = moveDeal(moved, { id: 'B', stage: 'proposal', index: 0 }, '2027-01-05')
  expect(back.find((card) => card.id === 'B')).toMatchObject({
    probability: 50,
    close_date: TODAY,
  })
})

test('making the same move twice changes nothing more', () => {
  const move = { id: 'A', stage: 'won', index: 1 } as const
  const once = moveDeal([...at('new', 'AB'), ...at('won', 'XY')], move, TODAY)
  expect(moveDeal(once, move, TODAY)).toEqual(once)
})

test('a deal deleted meanwhile is left out', () => {
  const deals = at('new', 'AB')
  expect(moveDeal(deals, { id: 'gone', stage: 'won', index: 0 }, TODAY)).toBe(deals)
})

test('a card dropped below the last Won card shown takes that place', () => {
  expect(dropIndex('won', 10, false)).toBe(9)
  expect(dropIndex('lost', 3, false)).toBe(3)
  expect(dropIndex('won', 24, true)).toBe(24)
  expect(dropIndex('new', 24, false)).toBe(24)
})

test('column and open totals follow a move', () => {
  const start = [...at('new', 'AB', 1000), ...at('proposal', 'P', 2000)]
  const moved = moveDeal(start, { id: 'A', stage: 'proposal', index: 0 }, TODAY)

  expect(totalValue(inColumn(moved, 'proposal'))).toBe(3000)
  expect(expectedRevenue(inColumn(moved, 'proposal'))).toBe(700)
})

test('each open stage’s share of the open value', () => {
  const deals = [...at('new', 'A', 100), ...at('proposal', 'B', 300), ...at('won', 'W', 900)]
  expect(openShares(deals).map(({ stage, percent }) => [stage.name, percent])).toEqual([
    ['New', 25],
    ['Proposal', 75],
  ])
  expect(openShares(at('won', 'W'))).toEqual([])
  expect(openShares([])).toEqual([])
  expect(openShares(at('new', 'A', 0))).toEqual([])
})
