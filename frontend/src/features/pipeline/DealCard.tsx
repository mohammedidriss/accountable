import { Draggable } from '@hello-pangea/dnd'
import { memo } from 'react'
import { useNavigate } from 'react-router'
import type { Deal } from '../../api/types'
import { LateBadge } from '../../components/Badge'
import { CloseDate } from '../../components/CloseDate'
import { Money } from '../../components/Money'
import { useToday } from '../../lib/dates'
import { isLate } from '../../lib/deals'
import { stageInfo } from '../../lib/stages'

/** Space and the arrow keys move a card, so Enter opens it. */
export const DealCard = memo(function DealCard({ deal, index }: { deal: Deal; index: number }) {
  const navigate = useNavigate()
  const late = isLate(deal, useToday())
  const open = () => navigate(`/deals/${deal.id}`)

  return (
    <Draggable draggableId={deal.id} index={index}>
      {(drag, { isDragging }) => (
        <article
          ref={drag.innerRef}
          {...drag.draggableProps}
          {...drag.dragHandleProps}
          aria-label={deal.name}
          onClick={open}
          onKeyDown={(event) => event.key === 'Enter' && open()}
          className={`mb-1.5 cursor-grab rounded-card bg-page p-2.5 hover:shadow-lift ${isDragging ? 'shadow-dialog' : ''}`}
        >
          <h3 className="text-[13px] leading-tight font-semibold wrap-anywhere">{deal.name}</h3>
          <p className="mt-0.5 min-h-4 text-xs text-muted">{deal.organization_name}</p>
          <div className="my-2 h-[5px] overflow-hidden rounded-full bg-lost-pale">
            <div
              className={`h-full rounded-full ${stageInfo(deal.stage).bar}`}
              style={{ width: `${deal.probability}%` }}
            />
          </div>
          <div className="flex justify-between gap-1.5 text-xs">
            <Money value={deal.value} />
            <span className="figure">{deal.probability}%</span>
          </div>
          <div className="mt-1.5 flex min-h-6 items-center justify-between gap-1.5 text-xs">
            <CloseDate deal={deal} none="No close date" />
            {late && <LateBadge />}
          </div>
        </article>
      )}
    </Draggable>
  )
})
