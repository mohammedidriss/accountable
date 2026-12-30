import { SearchX } from 'lucide-react'
import type { UseQueryResult } from '@tanstack/react-query'
import { useState, type ComponentType, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import type { Resource } from '../api/resource'
import { buttonStyle } from './Button'
import { ConfirmDelete } from './ConfirmDelete'
import { EmptyState } from './EmptyState'
import { Loaded } from './Loaded'
import { Page } from './Page'
import { RecordHeader } from './RecordHeader'

type Props<Detail> = {
  resource: Pick<Resource, 'name' | 'useDelete' | 'useDeleteImpact'>
  query: UseQueryResult<Detail, Error>
  noun: string
  Form: ComponentType<{ record?: Detail; onClose: () => void }>
  badge?: (record: Detail) => ReactNode
  fields: (record: Detail) => [label: string, value: ReactNode][]
  actions?: ReactNode
  children: (record: Detail) => ReactNode
}

/** One record's page: its details, with editing and deleting, and what is linked to it. */
export function RecordPage<Detail extends { id: string; name: string }>(props: Props<Detail>) {
  const { resource, query, noun, Form, badge, fields, actions, children } = props
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null)
  const navigate = useNavigate()
  const list = `/${resource.name}`
  const close = () => setOpen(null)

  if (query.error instanceof ApiError && query.error.status === 404) {
    return (
      <Page title={`This ${noun} was not found`}>
        <EmptyState
          icon={SearchX}
          title="It may have been deleted"
          text="The link may also be wrong."
        >
          <Link to={list} className={buttonStyle()}>
            Go to all {resource.name}
          </Link>
        </EmptyState>
      </Page>
    )
  }

  return (
    <Page
      title={query.data?.name ?? 'Loading'}
      back={{ to: list, label: `All ${resource.name}` }}
      actions={query.data && actions}
    >
      <Loaded query={query}>
        {(record) => (
          <>
            <RecordHeader
              name={record.name}
              badge={badge?.(record)}
              fields={fields(record)}
              onEdit={() => setOpen('edit')}
              onDelete={() => setOpen('delete')}
            />
            <div className="grid grid-cols-2 items-start gap-5">{children(record)}</div>
            {open === 'edit' && <Form record={record} onClose={close} />}
            {open === 'delete' && (
              <ConfirmDelete
                resource={resource}
                record={record}
                onClose={close}
                onDeleted={() => navigate(list, { replace: true })}
              />
            )}
          </>
        )}
      </Loaded>
    </Page>
  )
}
