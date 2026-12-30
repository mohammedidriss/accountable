import { isOpen, type Stage } from './stages'

/*
 * The backend has the same two rules in `backend/app/rules.py`. Both are tested with the
 * cases in `backend/tests/deal_rule_cases.json`.
 */

export function isLate(deal: { stage: Stage; close_date: string | null }, today: string) {
  return isOpen(deal.stage) && deal.close_date !== null && deal.close_date < today
}

/** Value times probability, added up first and rounded once, with halves going up. */
export function expectedRevenue(deals: { value: number; probability: number }[]) {
  const hundredths = deals.reduce((sum, deal) => sum + deal.value * deal.probability, 0)
  return Math.floor((hundredths + 50) / 100)
}

export const totalValue = (deals: { value: number }[]) =>
  deals.reduce((sum, deal) => sum + deal.value, 0)
