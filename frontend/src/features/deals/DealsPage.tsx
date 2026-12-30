import { Tag } from 'lucide-react'
import { Link } from 'react-router'
import { deals } from '../../api/deals'
import type { Deal } from '../../api/types'
import { CloseDate } from '../../components/CloseDate'
import type { Column } from '../../components/DataTable'
import { Money } from '../../components/Money'
import { RecordList } from '../../components/RecordList'
import { expectedRevenue } from '../../lib/deals'
import { stageInfo, STAGES } from '../../lib/stages'
import { DealForm } from './DealForm'
import { StageCell } from './StageCell'

const columns: Column<Deal>[] = [
  {
    name: 'Name',
    value: (row) => row.name,
    cell: (row) => (
      <Link to={`/deals/${row.id}`} className="font-semibold hover:underline">
        {row.name}
      </Link>
    ),
  },
  { name: 'Organization', value: (row) => row.organization_name },
  { name: 'Main contact', value: (row) => row.contact_name },
  {
    name: 'Stage',
    value: (row) => stageInfo(row.stage).name,
    order: (row) => STAGES.indexOf(stageInfo(row.stage)),
    cell: (row) => <StageCell deal={row} />,
  },
  {
    name: 'Value',
    value: (row) => row.value,
    cell: (row) => <Money value={row.value} />,
    right: true,
  },
  {
    name: 'Prob.',
    value: (row) => row.probability,
    cell: (row) => <span className="figure">{row.probability}%</span>,
    right: true,
  },
  {
    name: 'Expected',
    value: (row) => expectedRevenue([row]),
    cell: (row) => <Money value={expectedRevenue([row])} />,
    right: true,
  },
  {
    name: 'Close date',
    value: (row) => row.close_date,
    notSearched: true,
    cell: (row) => <CloseDate deal={row} />,
  },
]

export function DealsPage() {
  return (
    <RecordList
      resource={deals}
      query={deals.useList()}
      title="Deals"
      noun="deal"
      icon={Tag}
      purpose="Add a sale you are working on, with its value and the date you expect to close it."
      columns={columns}
      Form={DealForm}
    />
  )
}
