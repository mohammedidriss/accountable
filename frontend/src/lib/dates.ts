import { useSyncExternalStore } from 'react'

/** Plain dates are 'YYYY-MM-DD' strings, so they sort and compare as text. */
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')

const pad = (part: number) => String(part).padStart(2, '0')

function toPlainDate(moment: Date) {
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`
}

/** Days since 1970, counted without a time zone. */
function dayNumber(date: string) {
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000
}

/** This computer's date. */
export const today = () => toPlainDate(new Date())

export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from)

export function addDays(date: string, days: number) {
  return new Date((dayNumber(date) + days) * 86_400_000).toISOString().slice(0, 10)
}

/** 1 for Monday to 7 for Sunday. */
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7

export function formatDay(date: string) {
  const [, month, day] = date.split('-').map(Number)
  return `${day} ${MONTHS[month! - 1]}`
}

export const formatDate = (date: string) => `${formatDay(date)} ${date.slice(0, 4)}`

/** 'Tuesday 29 December 2026'. */
export function formatLongDate(date: string) {
  const parts = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' })
  return parts.format(new Date(`${date}T00:00:00Z`)).replace(',', '')
}

/** 'Dec' for '2026-12', with the year in full: 'Dec 2026'. */
export const formatMonth = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1]!
export const formatMonthYear = (month: string) => `${formatMonth(month)} ${month.slice(0, 4)}`

export const localDate = (time: string) => toPlainDate(new Date(time))

export function formatTime(time: string) {
  const moment = new Date(time)
  return `${pad(moment.getHours())}:${pad(moment.getMinutes())}`
}

export const formatDateTime = (time: string) =>
  `${formatDate(localDate(time))}, ${formatTime(time)}`

/** Between a UTC time and the value of a date and time input. */
export const toTimeInput = (time: string) => `${localDate(time)}T${formatTime(time)}`
export const fromTimeInput = (value: string) => new Date(value).toISOString()

function onReturn(update: () => void) {
  window.addEventListener('focus', update)
  document.addEventListener('visibilitychange', update)
  return () => {
    window.removeEventListener('focus', update)
    document.removeEventListener('visibilitychange', update)
  }
}

/** Today's date, worked out again when someone comes back to the window. */
export const useToday = () => useSyncExternalStore(onReturn, today)
