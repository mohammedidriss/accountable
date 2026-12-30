import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Props = {
  title: string
  subtitle?: string
  /** On a record's page, the way back to its list replaces the title. */
  back?: { to: string; label: string }
  actions?: ReactNode
  children: ReactNode
}

export function Page({ title, subtitle, back, actions, children }: Props) {
  return (
    <>
      <title>{`${title} | Accountable`}</title>
      <header className="mb-5 flex min-h-12 items-center justify-between gap-4">
        {back ? (
          <Link
            to={back.to}
            className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          >
            <ArrowLeft size={18} aria-hidden />
            {back.label}
          </Link>
        ) : (
          <div>
            <h1 className="text-2xl leading-tight font-semibold tracking-[-0.01em]">{title}</h1>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
        )}
        {actions && <div className="flex gap-2.5">{actions}</div>}
      </header>
      {children}
    </>
  )
}
