import { Link } from 'react-router'
import type { Activity } from '../../api/types'

type Props = { entry: Pick<Activity, 'contact_id' | 'contact_name' | 'deal_id' | 'deal_name'> }

/** A link to the contact or deal an activity is about. */
export function RecordLink({ entry }: Props) {
  const to = entry.deal_id ? `/deals/${entry.deal_id}` : `/contacts/${entry.contact_id}`
  return (
    <Link to={to} className="font-medium underline-offset-2 hover:underline">
      {entry.deal_name ?? entry.contact_name}
    </Link>
  )
}
