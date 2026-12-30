import { useSaveActivity } from '../../api/activities'
import type { Activity } from '../../api/types'
import { ErrorMessage } from '../../components/ErrorMessage'
import { Panel } from '../../components/Panel'
import { useToday } from '../../lib/dates'
import { dueText, groupFollowUps } from '../../lib/followUps'
import { RecordLink } from '../activities/RecordLink'

export function FollowUps({ entries }: { entries: Activity[] }) {
  const today = useToday()

  return (
    <Panel title="Follow-ups" note={entries.length ? 'Tick one when it is done' : undefined}>
      {entries.length === 0 && <p className="mt-4 text-muted">Nothing due</p>}
      {groupFollowUps(entries, today).map(({ name, entries: group }) => {
        const overdue = name === 'Overdue'
        return (
          <section key={name} aria-label={name}>
            <h3 className="mt-4.5 mb-1.5 flex items-center gap-2 font-semibold">
              {name}
              <span
                className={`figure text-[13px] ${overdue ? 'rounded-full bg-raspberry-text px-[9px] py-px text-panel' : 'text-muted'}`}
              >
                {group.length}
              </span>
            </h3>
            <ul className={overdue ? 'rounded-card bg-raspberry-pale px-3 py-1.5' : ''}>
              {group.map((entry) => (
                <FollowUp
                  key={entry.id}
                  entry={entry}
                  due={dueText(entry.follow_up_date!, today)}
                  overdue={overdue}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </Panel>
  )
}

function FollowUp({ entry, due, overdue }: { entry: Activity; due: string; overdue: boolean }) {
  const save = useSaveActivity(entry.id)
  // Ticked, it stays crossed out for the moment it takes to save and leave the list.
  const ticked = save.isPending || save.isSuccess

  return (
    <li className={`py-1.5 ${ticked ? 'line-through opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          aria-label={`Mark done: ${entry.description}`}
          className="mt-px size-5 flex-none cursor-pointer accent-cerulean-text"
          checked={ticked}
          disabled={ticked}
          onChange={() => save.mutate({ follow_up_done: true })}
        />
        <div className="min-w-0 flex-1">
          <p className="font-medium wrap-anywhere">{entry.description}</p>
          <p className={`text-[13px] ${overdue ? '' : 'text-muted'}`}>
            <RecordLink entry={entry} />
          </p>
        </div>
        <time
          dateTime={entry.follow_up_date!}
          className={`text-[13px] whitespace-nowrap ${overdue ? 'font-semibold text-raspberry-text' : 'font-medium text-muted'}`}
        >
          {due}
        </time>
      </div>
      <ErrorMessage error={save.error} />
    </li>
  )
}
