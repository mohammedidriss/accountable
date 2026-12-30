import type { ReactNode } from 'react'
import type { Dashboard } from '../../api/dashboard'
import { Money } from '../../components/Money'
import { count } from '../../lib/text'

const big = 'text-[28px] leading-tight font-semibold'

function Figure({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="font-medium text-muted">{label}</p>
      {children}
      {note && <p className="mt-0.5 text-[13px] text-muted">{note}</p>}
    </div>
  )
}

function Alarm({ number, one }: { number: number; one: string }) {
  return (
    <div>
      <span className={`figure ${big} ${number ? 'text-raspberry-text' : ''}`}>{number}</span>{' '}
      <span className="mt-0.5 block text-[13px] text-muted">
        {count(number, one).replace(/^\d+ /, '')}
      </span>
    </div>
  )
}

export function Figures({ figures }: { figures: Dashboard }) {
  const { won_this_month: won } = figures
  return (
    <section aria-label="Key figures" className="rounded-panel bg-panel p-6">
      <div className="grid grid-cols-2 gap-x-6 gap-y-5">
        <Figure label="Revenue won this month" note={`${count(won.deal_count, 'deal')} won`}>
          <Money value={won.revenue} className={big} />
        </Figure>
        <Figure label="Expected revenue" note="Value times probability of close">
          <Money value={figures.expected_revenue} className={big} />
        </Figure>
        <Figure label="Open pipeline" note={count(figures.open_deal_count, 'open deal')}>
          <Money value={figures.open_value} className={big} />
        </Figure>
        <Figure label="Needs attention">
          <div className="flex gap-6">
            <Alarm number={figures.late_deal_count} one="late deal" />
            <Alarm number={figures.overdue_follow_up_count} one="overdue follow-up" />
          </div>
        </Figure>
      </div>
    </section>
  )
}
