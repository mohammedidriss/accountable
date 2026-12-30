import type { Deal } from '../api/types'
import { formatDate, useToday } from '../lib/dates'
import { isLate } from '../lib/deals'

type Props = { deal: Pick<Deal, 'stage' | 'close_date'>; none?: string }

/** A deal's close date, in Raspberry when the deal is late. */
export function CloseDate({ deal, none = '' }: Props) {
  const late = isLate(deal, useToday())
  if (!deal.close_date) return <span className="text-muted">{none}</span>
  return (
    <span className={`whitespace-nowrap ${late ? 'font-semibold text-raspberry-text' : ''}`}>
      {formatDate(deal.close_date)}
    </span>
  )
}
