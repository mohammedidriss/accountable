import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { deals } from '../../api/deals'
import { Button } from '../../components/Button'
import { CloseDate } from '../../components/CloseDate'
import { Money } from '../../components/Money'
import { RecordPage } from '../../components/RecordPage'
import { expectedRevenue } from '../../lib/deals'
import { ActivityForm } from '../activities/ActivityForm'
import { Timeline } from '../activities/Timeline'
import { DealForm } from './DealForm'
import { StageCell } from './StageCell'

export function DealPage() {
  const id = useParams().id!
  const [logging, setLogging] = useState(false)

  return (
    <>
      <RecordPage
        resource={deals}
        query={deals.useOne(id)}
        noun="deal"
        Form={DealForm}
        badge={(deal) => <StageCell deal={deal} />}
        fields={(deal) => [
          ['Value', <Money value={deal.value} />],
          ['Probability of close', <span className="figure">{deal.probability}%</span>],
          ['Expected revenue', <Money value={expectedRevenue([deal])} />],
          ['Close date', <CloseDate deal={deal} none="None" />],
          [
            'Organization',
            deal.organization_id && (
              <Link
                to={`/organizations/${deal.organization_id}`}
                className="underline underline-offset-2"
              >
                {deal.organization_name}
              </Link>
            ),
          ],
          [
            'Main contact',
            deal.contact_id && (
              <Link to={`/contacts/${deal.contact_id}`} className="underline underline-offset-2">
                {deal.contact_name}
              </Link>
            ),
          ],
        ]}
        actions={
          <Button icon={Plus} onClick={() => setLogging(true)}>
            Log activity
          </Button>
        }
      >
        {(deal) => (
          <div className="col-span-2">
            <Timeline entries={deal.timeline} />
          </div>
        )}
      </RecordPage>
      {logging && <ActivityForm about={{ deal_id: id }} onClose={() => setLogging(false)} />}
    </>
  )
}
