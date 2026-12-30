import type { Status } from '../lib/contacts'
import type { Stage } from '../lib/stages'

export type Organization = {
  id: string
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  open_deal_count: number
  open_value: number
}

export type Contact = {
  id: string
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  status: Status
  organization_id: string | null
  organization_name: string | null
}

export type Deal = {
  id: string
  name: string
  stage: Stage
  value: number
  probability: number
  close_date: string | null
  position: number
  organization_id: string | null
  organization_name: string | null
  contact_id: string | null
  contact_name: string | null
}

export type LoggedKind = 'note' | 'call' | 'email'

export type Activity = {
  id: string
  kind: LoggedKind | 'stage_change'
  description: string
  occurred_at: string
  follow_up_date: string | null
  follow_up_done: boolean
  contact_id: string | null
  contact_name: string | null
  deal_id: string | null
  deal_name: string | null
}

export type OrganizationDetail = Organization & {
  contacts: Contact[]
  deals: Deal[]
  timeline: Activity[]
}
export type ContactDetail = Contact & { deals: Deal[]; timeline: Activity[] }
export type DealDetail = Deal & { timeline: Activity[] }

export type DeleteImpact = {
  contacts: number
  deals: number
  activities: number
  open_follow_ups: number
}
