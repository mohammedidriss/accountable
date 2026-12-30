import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  addDays,
  daysBetween,
  formatDate,
  formatDateTime,
  fromTimeInput,
  today,
  toTimeInput,
  weekday,
} from '../src/lib/dates'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe.each(['UTC', 'America/Los_Angeles', 'Pacific/Auckland'])('in %s', (zone) => {
  test('plain dates never move by a day', () => {
    vi.stubEnv('TZ', zone)
    expect(formatDate('2026-03-12')).toBe('12 Mar 2026')
    expect(formatDate('2026-01-01')).toBe('1 Jan 2026')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(daysBetween('2026-12-21', '2026-12-29')).toBe(8)
    expect([weekday('2026-12-28'), weekday('2027-01-03')]).toEqual([1, 7])
  })

  test('a time survives a trip through its input', () => {
    vi.stubEnv('TZ', zone)
    expect(fromTimeInput(toTimeInput('2026-07-05T14:30:00.000Z'))).toBe('2026-07-05T14:30:00.000Z')
  })
})

test('times and today follow the computer’s time zone', () => {
  vi.useFakeTimers({ now: new Date('2026-12-29T23:30:00Z') })
  vi.stubEnv('TZ', 'America/Los_Angeles')
  expect(today()).toBe('2026-12-29')
  expect(formatDateTime('2026-12-29T23:30:00Z')).toBe('29 Dec 2026, 15:30')

  vi.stubEnv('TZ', 'Pacific/Auckland')
  expect(today()).toBe('2026-12-30')
  expect(formatDateTime('2026-12-29T23:30:00Z')).toBe('30 Dec 2026, 12:30')
})
