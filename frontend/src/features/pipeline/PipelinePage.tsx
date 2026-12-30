import { DragDropContext, type DropResult } from '@hello-pangea/dnd'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { deals } from '../../api/deals'
import type { Deal } from '../../api/types'
import { Button } from '../../components/Button'
import { ErrorMessage } from '../../components/ErrorMessage'
import { Loaded } from '../../components/Loaded'
import { Page } from '../../components/Page'
import { dropIndex, inColumn } from '../../lib/board'
import { STAGES, type Stage } from '../../lib/stages'
import { DealForm } from '../deals/DealForm'
import { PipelineSummary } from './PipelineSummary'
import { StageColumn } from './StageColumn'
import { useBoard } from './useBoard'

export function PipelinePage() {
  const [addingTo, setAddingTo] = useState<Stage | null>(null)

  return (
    <Page
      title="Pipeline"
      actions={
        <Button icon={Plus} onClick={() => setAddingTo('new')}>
          Add deal
        </Button>
      }
    >
      <Loaded query={deals.useList()}>
        {(saved) => <Board saved={saved} onAdd={setAddingTo} />}
      </Loaded>
      {addingTo && <DealForm stage={addingTo} onClose={() => setAddingTo(null)} />}
    </Page>
  )
}

function Board({ saved, onAdd }: { saved: Deal[]; onAdd: (stage: Stage) => void }) {
  const board = useBoard(saved)
  const [showingAll, setShowingAll] = useState<Stage[]>([])

  function toggle(stage: Stage) {
    setShowingAll((stages) =>
      stages.includes(stage) ? stages.filter((other) => other !== stage) : [...stages, stage],
    )
  }

  function drop({ draggableId, source, destination }: DropResult) {
    if (!destination) return
    const stage = destination.droppableId as Stage
    const index = dropIndex(stage, destination.index, showingAll.includes(stage))
    if (stage === source.droppableId && index === source.index) return
    board.move({ id: draggableId, stage, index })
  }

  return (
    <>
      <PipelineSummary deals={board.deals} />
      {board.error && (
        <div className="mb-5">
          <ErrorMessage
            error={new Error(`The move was not saved, so it was undone. ${board.error.message}`)}
          />
        </div>
      )}
      <DragDropContext onDragEnd={drop}>
        {/* Below about 1,400 px the six columns don't fit, and the board scrolls sideways. */}
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-[repeat(6,minmax(178px,1fr))] gap-2.5">
            {STAGES.map(({ id }) => (
              <StageColumn
                key={id}
                stage={id}
                deals={inColumn(board.deals, id)}
                showsAll={showingAll.includes(id)}
                onToggle={() => toggle(id)}
                onAdd={() => onAdd(id)}
              />
            ))}
          </div>
        </div>
      </DragDropContext>
    </>
  )
}
