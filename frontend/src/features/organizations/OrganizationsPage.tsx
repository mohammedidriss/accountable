import { Building2 } from 'lucide-react'
import { Link } from 'react-router'
import { organizations } from '../../api/organizations'
import type { Organization } from '../../api/types'
import type { Column } from '../../components/DataTable'
import { Money } from '../../components/Money'
import { RecordList } from '../../components/RecordList'
import { OrganizationForm } from './OrganizationForm'

const columns: Column<Organization>[] = [
  {
    name: 'Name',
    value: (row) => row.name,
    cell: (row) => (
      <Link to={`/organizations/${row.id}`} className="font-semibold hover:underline">
        {row.name}
      </Link>
    ),
  },
  { name: 'Industry', value: (row) => row.industry },
  { name: 'Website', value: (row) => row.website },
  {
    name: 'Contacts',
    value: (row) => row.contact_count,
    cell: (row) => <span className="figure">{row.contact_count}</span>,
    right: true,
  },
  {
    name: 'Open deals',
    value: (row) => row.open_deal_count,
    cell: (row) => <span className="figure">{row.open_deal_count}</span>,
    right: true,
  },
  {
    name: 'Open pipeline',
    value: (row) => row.open_value,
    cell: (row) => <Money value={row.open_value} />,
    right: true,
  },
]

export function OrganizationsPage() {
  return (
    <RecordList
      resource={organizations}
      query={organizations.useList()}
      title="Organizations"
      noun="organization"
      icon={Building2}
      purpose="Add the companies you do business with, then link their contacts and deals to them."
      columns={columns}
      Form={OrganizationForm}
    />
  )
}
