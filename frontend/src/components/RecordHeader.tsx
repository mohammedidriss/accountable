import { Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'

type Props = {
  name: string
  badge?: ReactNode
  /** The label and value of each field. Empty ones are shown as "None". */
  fields: [label: string, value: ReactNode][]
  onEdit: () => void
  onDelete: () => void
}

/** The top panel of a record's page. */
export function RecordHeader({ name, badge, fields, onEdit, onDelete }: Props) {
  return (
    <section className="mb-5 rounded-panel bg-panel p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-h-11 min-w-0 flex-wrap items-center gap-3">
          <h1 className="text-2xl leading-tight font-semibold tracking-[-0.01em] wrap-anywhere">
            {name}
          </h1>
          {badge}
        </div>
        <div className="flex gap-2.5">
          <Button look="secondary" icon={Pencil} onClick={onEdit}>
            Edit
          </Button>
          <Button look="secondary" icon={Trash2} onClick={onDelete}>
            Delete
          </Button>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-4 gap-x-6 gap-y-4">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[13px] text-muted">{label}</dt>
            <dd className="mt-0.5 font-medium wrap-anywhere whitespace-pre-line">
              {value || <span className="font-normal text-muted">None</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
