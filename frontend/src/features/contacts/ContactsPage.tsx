import { User } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { contacts } from '../../api/contacts'
import type { Contact } from '../../api/types'
import { StatusBadge } from '../../components/Badge'
import type { Column } from '../../components/DataTable'
import { RecordList } from '../../components/RecordList'
import { STATUSES, statusInfo } from '../../lib/contacts'
import { ContactForm } from './ContactForm'

/** A long address may wrap, but only after the @. */
function Email({ address }: { address: string }) {
  const at = address.indexOf('@') + 1
  return (
    <>
      {address.slice(0, at)}
      <wbr />
      {address.slice(at)}
    </>
  )
}

const columns: Column<Contact>[] = [
  {
    name: 'Name',
    value: (row) => row.name,
    cell: (row) => (
      <Link to={`/contacts/${row.id}`} className="font-semibold hover:underline">
        {row.name}
      </Link>
    ),
  },
  { name: 'Organization', value: (row) => row.organization_name },
  { name: 'Job title', value: (row) => row.job_title },
  {
    name: 'Email',
    value: (row) => row.email,
    cell: (row) => <Email address={row.email ?? ''} />,
  },
  {
    name: 'Phone',
    value: (row) => row.phone,
    cell: (row) => <span className="figure text-[13px]">{row.phone}</span>,
  },
  {
    name: 'Status',
    value: (row) => statusInfo(row.status).name,
    order: (row) => STATUSES.indexOf(statusInfo(row.status)),
    cell: (row) => <StatusBadge status={row.status} />,
  },
]

const choices = [{ id: null, name: 'All' }, ...STATUSES]

export function ContactsPage() {
  // Kept in the address, so a filtered list can be bookmarked and survives a refresh.
  const [params, setParams] = useSearchParams()
  const status = STATUSES.find(({ id }) => id === params.get('status'))?.id ?? null

  return (
    <RecordList
      resource={contacts}
      query={contacts.useList()}
      title="Contacts"
      noun="contact"
      icon={User}
      purpose="Add the people you deal with, from new leads to long-standing customers."
      columns={columns}
      Form={ContactForm}
      shows={(row) => !status || row.status === status}
      filter={(rows) => (
        <div role="group" aria-label="Status" className="flex gap-1 rounded-[14px] bg-page p-1">
          {choices.map(({ id, name }) => (
            <button
              key={name}
              type="button"
              aria-pressed={id === status}
              onClick={() => setParams(id ? { status: id } : {}, { replace: true })}
              className={`min-h-9 rounded-[10px] px-3.5 font-semibold whitespace-nowrap ${id === status ? 'bg-midnight text-panel' : 'hover:bg-lost-pale'}`}
            >
              {name}{' '}
              <span className="figure text-[13px]">
                {id ? rows.filter((row) => row.status === id).length : rows.length}
              </span>
            </button>
          ))}
        </div>
      )}
    />
  )
}
