import { addDays, daysBetween, formatDate, formatDay, weekday } from './dates'
import { count } from './text'

export type FollowUpGroup = 'Overdue' | 'This week' | 'Next week' | 'Later'

function groupOf(due: string, today: string): FollowUpGroup {
  const sunday = addDays(today, 7 - weekday(today))
  if (due < today) return 'Overdue'
  if (due <= sunday) return 'This week'
  return due <= addDays(sunday, 7) ? 'Next week' : 'Later'
}

/** Follow-ups by when they are due. Weeks end on Sunday, and empty groups are left out. */
export function groupFollowUps<Entry extends { follow_up_date: string | null }>(
  entries: Entry[],
  today: string,
) {
  const names: FollowUpGroup[] = ['Overdue', 'This week', 'Next week', 'Later']
  return names
    .map((name) => ({
      name,
      entries: entries.filter((entry) => groupOf(entry.follow_up_date!, today) === name),
    }))
    .filter((group) => group.entries.length > 0)
}

/** '8 days overdue', 'Today', 'Tomorrow' or '4 Jan', with the year when it isn't near. */
export function dueText(due: string, today: string) {
  const days = daysBetween(today, due)
  if (days < 0) return `${count(-days, 'day')} overdue`
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return days < 180 ? formatDay(due) : formatDate(due)
}
