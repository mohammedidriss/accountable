import type { Deal } from '../api/types'
import { totalValue } from './deals'
import { isOpen, OPEN_STAGES, stageInfo, type Stage } from './stages'

/** Won and Lost keep growing, so they show this many cards until asked for the rest. */
export const CLOSED_LIMIT = 10

/** Put a card at `index` in a column, counted without the card itself. */
export type Move = { id: string; stage: Stage; index: number }

export const inColumn = (deals: Deal[], stage: Stage) =>
  deals.filter((deal) => deal.stage === stage).sort((a, b) => a.position - b.position)

/**
 * The deals after a move, with what a new stage sets by itself. The backend does the same in
 * `services/deals.py`. Doing it here too lets the board change before the server answers.
 */
export function moveDeal(deals: Deal[], { id, stage, index }: Move, today: string): Deal[] {
  const deal = deals.find((other) => other.id === id)
  if (!deal) return deals
  const moved =
    deal.stage === stage
      ? deal
      : {
          ...deal,
          stage,
          probability: stageInfo(stage).probability,
          close_date: isOpen(stage) ? deal.close_date : today,
        }
  const others = deals.filter((other) => other.id !== id)
  const target = inColumn(others, stage)
  target.splice(index, 0, moved)
  const renumbered = [target, deal.stage === stage ? [] : inColumn(others, deal.stage)].flatMap(
    (column) => column.map((card, position) => ({ ...card, position })),
  )
  const changed = new Map(renumbered.map((card) => [card.id, card]))
  return deals.map((other) => changed.get(other.id) ?? other)
}

/** Where a dropped card goes. Below the last card shown, it takes that card's place. */
export function dropIndex(stage: Stage, index: number, showsAll: boolean) {
  return isOpen(stage) || showsAll ? index : Math.min(index, CLOSED_LIMIT - 1)
}

/** Each open stage's share of the open value, leaving out stages with none. */
export function openShares(deals: Deal[]) {
  const total = totalValue(deals.filter((deal) => isOpen(deal.stage)))
  return OPEN_STAGES.map((stage) => {
    const value = totalValue(deals.filter((deal) => deal.stage === stage.id))
    return { stage, value, percent: total ? Math.round((value / total) * 100) : 0 }
  }).filter(({ value }) => value > 0)
}
