import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useDeleteActivity, useSaveActivity } from '../../api/activities'
import type { Activity } from '../../api/types'
import { IconButton } from '../../components/Button'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ErrorMessage } from '../../components/ErrorMessage'
import { Panel } from '../../components/Panel'
import { formatDate, formatDateTime, useToday } from '../../lib/dates'
import { ActivityForm } from './ActivityForm'
import { ActivityIcon } from './ActivityIcon'
import { RecordLink } from './RecordLink'

type Props = {
  entries: Activity[]
  note?: string
  /** Which entries say what they are about: those not from the page's own record. */
  labeled?: (entry: Activity) => boolean
}

export function Timeline({ entries, note, labeled = () => false }: Props) {
  return (
    <Panel title="Timeline" note={note}>
      {entries.length === 0 ? (
        <p className="mt-5 text-muted">Nothing has happened here yet.</p>
      ) : (
        <ol className="mt-5 grid gap-5">
          {entries.map((entry) => (
            <TimelineEntry key={entry.id} entry={entry} labeled={labeled(entry)} />
          ))}
        </ol>
      )}
    </Panel>
  )
}

function TimelineEntry({ entry, labeled }: { entry: Activity; labeled: boolean }) {
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null)
  const remove = useDeleteActivity(entry.id)
  const close = () => setOpen(null)

  return (
    <li className="flex items-start gap-3.5">
      <ActivityIcon kind={entry.kind} />
      <div className="min-w-0 flex-1">
        <p className="font-medium wrap-anywhere whitespace-pre-line">{entry.description}</p>
        <p className="mt-0.5 text-[13px] text-muted">
          {labeled && (
            <>
              <RecordLink entry={entry} />
              {', '}
            </>
          )}
          <time dateTime={entry.occurred_at}>{formatDateTime(entry.occurred_at)}</time>
        </p>
        {entry.follow_up_date && <FollowUp entry={entry} due={entry.follow_up_date} />}
      </div>
      {entry.kind !== 'stage_change' && (
        <div className="-mt-0.5 flex flex-none">
          <IconButton icon={Pencil} label="Edit activity" onClick={() => setOpen('edit')} />
          <IconButton icon={Trash2} label="Delete activity" onClick={() => setOpen('delete')} />
        </div>
      )}
      {open === 'edit' && <ActivityForm record={entry} onClose={close} />}
      {open === 'delete' && (
        <ConfirmDialog
          title="Delete this activity?"
          error={remove.error}
          busy={remove.isPending}
          onClose={close}
          onConfirm={() => remove.mutate(undefined, { onSuccess: close })}
        >
          <p className="wrap-anywhere">{entry.description}</p>
          {entry.follow_up_date && <p>Its follow-up will be deleted too.</p>}
          <p className="text-muted">This can't be undone.</p>
        </ConfirmDialog>
      )}
    </li>
  )
}

function FollowUp({ entry, due }: { entry: Activity; due: string }) {
  const save = useSaveActivity(entry.id)
  const today = useToday()
  const overdue = !entry.follow_up_done && due < today
  const status = entry.follow_up_done ? 'done' : overdue ? 'overdue' : 'to do'

  return (
    <>
      <label
        className={`mt-2 inline-flex min-h-10 items-center gap-2.5 rounded-card px-3 text-[13px] font-medium ${overdue ? 'bg-raspberry-pale text-raspberry-text' : 'bg-page'}`}
      >
        <input
          type="checkbox"
          className="size-5 accent-cerulean-text"
          checked={entry.follow_up_done}
          disabled={save.isPending}
          onChange={(event) => save.mutate({ follow_up_done: event.target.checked })}
        />
        Follow up {formatDate(due)}, {status}
      </label>
      <ErrorMessage error={save.error} />
    </>
  )
}
