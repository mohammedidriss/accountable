import type { Activity } from '../../api/types'
import { Panel } from '../../components/Panel'
import { daysBetween, formatDate, formatTime, localDate, useToday } from '../../lib/dates'
import { ActivityIcon } from '../activities/ActivityIcon'
import { RecordLink } from '../activities/RecordLink'

function whenText(time: string, today: string) {
  const days = daysBetween(localDate(time), today)
  const day = days === 0 ? 'today' : days === 1 ? 'yesterday' : formatDate(localDate(time))
  return `${day}, ${formatTime(time)}`
}

export function RecentActivity({ entries }: { entries: Activity[] }) {
  const today = useToday()
  return (
    <Panel title="Recent activity">
      {entries.length === 0 ? (
        <p className="mt-4 text-muted">
          Nothing yet. What you log on a contact or deal shows here.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-start gap-3">
              <ActivityIcon kind={entry.kind} />
              <div className="min-w-0">
                <p className="font-medium wrap-anywhere">{entry.description}</p>
                <p className="text-[13px] text-muted">
                  <RecordLink entry={entry} />, {whenText(entry.occurred_at, today)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
