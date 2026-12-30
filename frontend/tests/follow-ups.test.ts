import { expect, test } from 'vitest'
import { dueText, groupFollowUps } from '../src/lib/followUps'

const group = (today: string, ...dates: string[]) =>
  groupFollowUps(
    dates.map((follow_up_date) => ({ follow_up_date })),
    today,
  ).map(({ name, entries }) => `${name}: ${entries.map((entry) => entry.follow_up_date).join(' ')}`)

test('weeks end on Sunday, across the new year', () => {
  // 29 December 2026 is a Tuesday.
  expect(
    group(
      '2026-12-29',
      '2026-12-28',
      '2026-12-29',
      '2027-01-03',
      '2027-01-04',
      '2027-01-10',
      '2027-01-11',
    ),
  ).toEqual([
    'Overdue: 2026-12-28',
    'This week: 2026-12-29 2027-01-03',
    'Next week: 2027-01-04 2027-01-10',
    'Later: 2027-01-11',
  ])
})

test('on a Sunday, tomorrow is next week', () => {
  expect(group('2027-01-03', '2027-01-03', '2027-01-04')).toEqual([
    'This week: 2027-01-03',
    'Next week: 2027-01-04',
  ])
})

test('on a Monday, the week runs to Sunday, and empty groups are left out', () => {
  expect(group('2027-01-04', '2027-01-10', '2027-01-18')).toEqual([
    'This week: 2027-01-10',
    'Later: 2027-01-18',
  ])
  expect(group('2027-01-04')).toEqual([])
})

test.each([
  ['2026-12-21', '8 days overdue'],
  ['2026-12-28', '1 day overdue'],
  ['2026-12-29', 'Today'],
  ['2026-12-30', 'Tomorrow'],
  ['2027-01-04', '4 Jan'],
  ['2027-12-01', '1 Dec 2027'],
])('%s is shown as %s', (due, text) => {
  expect(dueText(due, '2026-12-29')).toBe(text)
})
