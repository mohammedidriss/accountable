import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = { icon: LucideIcon; title: string; text: string; children?: ReactNode }

export function EmptyState({ icon: Icon, title, text, children }: Props) {
  return (
    <section className="grid justify-items-center gap-2 rounded-panel bg-panel px-6 py-20 text-center">
      <span className="mb-2 grid size-14 place-items-center rounded-card bg-page">
        <Icon size={26} strokeWidth={1.8} aria-hidden />
      </span>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-muted">{text}</p>
      {children && <div className="mt-4">{children}</div>}
    </section>
  )
}
