import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Contact, Deal } from '../api/types'
import { StageCell } from '../features/deals/StageCell'
import { count } from '../lib/text'
import { StatusBadge } from './Badge'
import { CloseDate } from './CloseDate'
import { Money } from './Money'
import { Panel } from './Panel'

type Props<Row> = {
  title: string
  noun: string
  rows: Row[]
  headings: { name: string; right?: boolean }[]
  cells: (row: Row) => ReactNode[]
  action?: ReactNode
}

/** A small table of the records linked to the one on the page. */
function LinkedTable<Row extends { id: string }>(props: Props<Row>) {
  const { title, noun, rows, headings, cells, action } = props
  return (
    <Panel title={title} note={rows.length ? count(rows.length, noun) : undefined} action={action}>
      {rows.length === 0 ? (
        <p className="mt-3 text-muted">No {noun}s linked.</p>
      ) : (
        <table className="mt-3 w-full">
          <thead>
            <tr className="text-[13px] text-muted">
              {headings.map(({ name, right }) => (
                <th
                  key={name}
                  className={`py-1.5 pr-3 font-medium last:pr-0 ${right ? 'text-right' : 'text-left'}`}
                >
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {cells(row).map((cell, index) => (
                  <td
                    key={headings[index]!.name}
                    className={`py-2 pr-3 last:pr-0 ${headings[index]!.right ? 'text-right' : ''}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  )
}

const nameLink = (to: string, name: string) => (
  <Link to={to} className="font-semibold hover:underline">
    {name}
  </Link>
)

export function LinkedContacts({ contacts, action }: { contacts: Contact[]; action?: ReactNode }) {
  return (
    <LinkedTable
      title="Contacts"
      noun="contact"
      rows={contacts}
      headings={[{ name: 'Name' }, { name: 'Job title' }, { name: 'Status' }]}
      cells={(contact) => [
        nameLink(`/contacts/${contact.id}`, contact.name),
        contact.job_title,
        <StatusBadge status={contact.status} />,
      ]}
      action={action}
    />
  )
}

export function LinkedDeals({ deals, action }: { deals: Deal[]; action?: ReactNode }) {
  return (
    <LinkedTable
      title="Deals"
      noun="deal"
      rows={deals}
      headings={[
        { name: 'Name' },
        { name: 'Stage' },
        { name: 'Value', right: true },
        { name: 'Close date' },
      ]}
      cells={(deal) => [
        nameLink(`/deals/${deal.id}`, deal.name),
        <StageCell deal={deal} />,
        <Money value={deal.value} />,
        <CloseDate deal={deal} none="None" />,
      ]}
      action={action}
    />
  )
}
