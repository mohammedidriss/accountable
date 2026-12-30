import { useQuery } from '@tanstack/react-query'
import type { Stage } from '../lib/stages'
import { request } from './client'
import type { Activity } from './types'

export type MonthWon = { month: string; revenue: number; deal_count: number }

export type FunnelStage = {
  stage: Stage
  deal_count: number
  value: number
  expected_revenue: number
  /** The value of the deals at this stage or a later one. */
  value_reached: number
}

export type Dashboard = {
  won_this_month: MonthWon
  open_value: number
  open_deal_count: number
  expected_revenue: number
  late_deal_count: number
  overdue_follow_up_count: number
  won_by_month: MonthWon[]
  funnel: FunnelStage[]
  follow_ups: Activity[]
  recent_activity: Activity[]
}

export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => request<Dashboard>('GET', '/dashboard') })
