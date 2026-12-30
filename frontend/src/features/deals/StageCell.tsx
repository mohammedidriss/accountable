import type { Deal } from '../../api/types'
import { LateBadge, StageBadge } from '../../components/Badge'
import { useToday } from '../../lib/dates'
import { isLate } from '../../lib/deals'

/** The stage, with the Late badge beside it when it applies. */
export function StageCell({ deal }: { deal: Deal }) {
  const late = isLate(deal, useToday())
  return (
    <span className="inline-flex flex-wrap gap-1">
      <StageBadge stage={deal.stage} />
      {late && <LateBadge />}
    </span>
  )
}
