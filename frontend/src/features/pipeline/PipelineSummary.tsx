import type { ReactNode } from 'react'
import type { Deal } from '../../api/types'
import { Money } from '../../components/Money'
import { openShares } from '../../lib/board'
import { expectedRevenue, totalValue } from '../../lib/deals'
import { isOpen } from '../../lib/stages'

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

/** The totals of the open deals, and how their value is split between the stages. */
export function PipelineSummary({ deals }: { deals: Deal[] }) {
  const open = deals.filter((deal) => isOpen(deal.stage))
  const shares = openShares(deals)

  return (
    <section aria-label="Open deals" className="mb-5 rounded-panel bg-panel p-6">
      <dl className="flex flex-wrap gap-x-10 gap-y-2">
        <Figure label="Open pipeline">
          <Money value={totalValue(open)} className="text-2xl font-semibold" />
        </Figure>
        <Figure label="Expected revenue">
          <Money value={expectedRevenue(open)} className="text-2xl font-semibold" />
        </Figure>
        <Figure label="Open deals">
          <span className="figure text-2xl font-semibold">{open.length}</span>
        </Figure>
      </dl>
      {shares.length > 0 && (
        <ul aria-label="Share of the open pipeline" className="mt-3.5 flex gap-1">
          {shares.map(({ stage, value, percent }) => (
            <li
              key={stage.id}
              className="min-w-28 text-[13px] transition-[flex-grow] duration-300 motion-reduce:transition-none"
              style={{ flexGrow: value, flexBasis: 0 }}
            >
              <span className={`mb-1.5 block h-5 rounded-lg ${stage.bar}`} />
              <b className="font-semibold">{stage.name}</b> {percent}%
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
