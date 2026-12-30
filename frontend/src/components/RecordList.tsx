import { Plus, Upload, type LucideIcon } from 'lucide-react'
import { useState, type ComponentType, type ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { Resource } from '../api/resource'
import { ImportDialog } from '../features/import/ImportDialog'
import { Button } from './Button'
import { ConfirmDelete } from './ConfirmDelete'
import { DataTable, type Column } from './DataTable'
import { EmptyState } from './EmptyState'
import { Loaded } from './Loaded'
import { Page } from './Page'

type Props<Row> = {
  resource: Pick<Resource, 'name' | 'useDelete' | 'useDeleteImpact'>
  query: UseQueryResult<Row[], Error>
  title: string
  /** One of them, such as 'deal'. */
  noun: string
  icon: LucideIcon
  purpose: string
  columns: Column<Row>[]
  Form: ComponentType<{ record?: Row; onClose: () => void }>
  /** A filter beside the search box, and which rows it lets through. */
  filter?: (rows: Row[]) => ReactNode
  shows?: (row: Row) => boolean
}

type Open<Row> = { kind: 'add' | 'import' } | { kind: 'edit' | 'delete'; record: Row } | null

/** The screen for one kind of record: its table, with adding, editing and deleting. */
export function RecordList<Row extends { id: string; name: string }>(props: Props<Row>) {
  const { resource, query, title, noun, icon, purpose, columns, Form, filter, shows } = props
  const [open, setOpen] = useState<Open<Row>>(null)
  const close = () => setOpen(null)
  const buttons = (
    <div className="flex gap-2.5">
      <Button look="secondary" icon={Upload} onClick={() => setOpen({ kind: 'import' })}>
        Import
      </Button>
      <Button icon={Plus} onClick={() => setOpen({ kind: 'add' })}>
        Add {noun}
      </Button>
    </div>
  )

  return (
    <Page title={title} actions={buttons}>
      <Loaded query={query}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon={icon} title={`No ${resource.name} yet`} text={purpose} />
          ) : (
            <DataTable
              rows={shows ? rows.filter(shows) : rows}
              columns={columns}
              noun={resource.name}
              link={(row) => `/${resource.name}/${row.id}`}
              onEdit={(record) => setOpen({ kind: 'edit', record })}
              onDelete={(record) => setOpen({ kind: 'delete', record })}
              filter={filter?.(rows)}
            />
          )
        }
      </Loaded>
      {open?.kind === 'add' && <Form onClose={close} />}
      {open?.kind === 'import' && (
        <ImportDialog resource={resource.name} noun={noun} onClose={close} />
      )}
      {open?.kind === 'edit' && <Form record={open.record} onClose={close} />}
      {open?.kind === 'delete' && (
        <ConfirmDelete resource={resource} record={open.record} onClose={close} />
      )}
    </Page>
  )
}
