import type { ReactNode } from 'react'

type Props = { title: string; note?: string; action?: ReactNode; children: ReactNode }

export function Panel({ title, note, action, children }: Props) {
  return (
    <section aria-label={title} className="min-w-0 rounded-panel bg-panel p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {note && <p className="mt-0.5 text-[13px] text-muted">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
