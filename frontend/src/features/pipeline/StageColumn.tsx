import { Droppable } from '@hello-pangea/dnd'
import { Plus } from 'lucide-react'
import type { Deal } from '../../api/types'
import { StageBadge } from '../../components/Badge'
import { IconButton } from '../../components/Button'
import { Money } from '../../components/Money'
import { CLOSED_LIMIT } from '../../lib/board'
import { expectedRevenue, totalValue } from '../../lib/deals'
import { stageInfo, type Stage } from '../../lib/stages'
import { count } from '../../lib/text'
import { DealCard } from './DealCard'

type Props = {
  stage: Stage
  deals: Deal[]
  showsAll: boolean
  onToggle: () => void
  onAdd: () => void
}

export function StageColumn({ stage, deals, showsAll, onToggle, onAdd }: Props) {
  const { name, open } = stageInfo(stage)
  const hidden = open ? 0 : Math.max(0, deals.length - CLOSED_LIMIT)
  const shown = showsAll || hidden === 0 ? deals : deals.slice(0, CLOSED_LIMIT)

  return (
    <section aria-label={name} className="flex min-w-0 flex-col rounded-panel bg-panel p-2.5">
      <header className="px-1 pt-1 pb-3">
        <div className="flex items-center gap-1.5">
          <h2>
            <StageBadge stage={stage} />
          </h2>
          <span className="figure text-[13px]">{deals.length}</span>
          <IconButton
            icon={Plus}
            label={`Add a deal in ${name}`}
            onClick={onAdd}
            className="-my-1 -mr-1.5 ml-auto text-midnight"
          />
        </div>
        <p className="mt-2.5">
          <Money value={totalValue(deals)} className="font-semibold" />
        </p>
        <p className="mt-0.5 text-[13px] text-muted">
          Expected{' '}
          <span className="figure text-xs">
            <Money value={expectedRevenue(deals)} />
          </span>
        </p>
      </header>
      <Droppable droppableId={stage}>
        {(drop, { isDraggingOver }) => (
          <div
            ref={drop.innerRef}
            {...drop.droppableProps}
            className={`min-h-28 flex-1 rounded-card transition-colors ${isDraggingOver ? 'bg-sea-green-pale' : ''}`}
          >
            {shown.map((deal, index) => (
              <DealCard key={deal.id} deal={deal} index={index} />
            ))}
            {drop.placeholder}
          </div>
        )}
      </Droppable>
      {hidden > 0 && (
        <button
          type="button"
          onClick={onToggle}
          className="mt-1.5 min-h-11 rounded-card bg-page text-[13px] font-semibold hover:bg-lost-pale"
        >
          {showsAll ? 'Show fewer deals' : `Show ${count(hidden, 'more deal')}`}
        </button>
      )}
    </section>
  )
}
