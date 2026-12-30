import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Button, IconButton } from './Button'

type Value = string | number | null

export type Column<Row> = {
  name: string
  /** What the column is searched and sorted by. Text is searched. Empty values sort last. */
  value: (row: Row) => Value
  /** To sort by something other than the value, such as the order of the stages. */
  order?: (row: Row) => number
  /** Leave a text value out of the search, such as a date's 'YYYY-MM-DD'. */
  notSearched?: boolean
  cell?: (row: Row) => ReactNode
  right?: boolean
}

type Props<Row> = {
  rows: Row[]
  columns: Column<Row>[]
  /** What the rows are, such as 'deals'. */
  noun: string
  link: (row: Row) => string
  onEdit: (row: Row) => void
  onDelete: (row: Row) => void
  /** A filter to show beside the search box. */
  filter?: ReactNode
}

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
})

function compare(a: Value, b: Value) {
  return typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).localeCompare(String(b), 'en', { sensitivity: 'base', numeric: true })
}

export function DataTable<Row extends { id: string; name: string }>(props: Props<Row>) {
  const { rows, columns, noun, link, onEdit, onDelete, filter } = props
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const definitions = useMemo(() => {
    const helper = createColumnHelper<typeof features, Row>()
    return helper.columns(
      columns.map((column) =>
        helper.accessor((row: Row) => column.value(row) ?? undefined, {
          id: column.name,
          header: column.name,
          sortUndefined: 'last',
          sortFn: (a, b) =>
            column.order
              ? column.order(a.original) - column.order(b.original)
              : compare(column.value(a.original), column.value(b.original)),
        }),
      ),
    )
  }, [columns])

  const searched = useMemo(
    () =>
      new Set(
        columns
          .filter((column) => !column.notSearched)
          .filter((column) => rows.some((row) => typeof column.value(row) === 'string'))
          .map((column) => column.name),
      ),
    [columns, rows],
  )

  const table = useTable({
    features,
    data: rows,
    columns: definitions,
    getRowId: (row) => row.id,
    state: { globalFilter: search.trim() },
    globalFilterFn: 'includesString',
    getColumnCanGlobalFilter: (column) => searched.has(column.id),
    sortDescFirst: false,
    enableMultiSort: false,
  })
  const shown = table.getRowModel().rows

  return (
    <section className="rounded-panel bg-panel p-6">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <label className="flex w-full max-w-[420px] items-center gap-2.5 rounded-card bg-page px-3.5 text-muted focus-within:outline-3 focus-within:outline-cerulean">
          <Search size={18} strokeWidth={1.8} className="flex-none" aria-hidden />
          <input
            type="search"
            aria-label={`Search ${noun}`}
            placeholder={`Search ${noun}`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-h-11 min-w-0 flex-1 text-midnight outline-none placeholder:text-muted"
          />
        </label>
        {filter}
      </div>

      {shown.length === 0 ? (
        <div className="grid justify-items-center gap-3 py-16 text-center">
          <p className="font-medium">
            {search.trim() ? `No ${noun} match “${search.trim()}”.` : `No ${noun} to show.`}
          </p>
          {search && (
            <Button look="secondary" onClick={() => setSearch('')}>
              Clear search
            </Button>
          )}
        </div>
      ) : (
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              {table.getHeaderGroups()[0]!.headers.map((header, index) => {
                const direction = header.column.getIsSorted()
                const { right } = columns[index]!
                return (
                  <th
                    key={header.id}
                    aria-sort={
                      direction ? (direction === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                    className={`p-0 text-[13px] font-medium text-muted ${right ? 'text-right' : 'text-left'}`}
                  >
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      className={`inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 whitespace-nowrap hover:text-midnight ${direction ? 'font-semibold text-midnight' : ''}`}
                    >
                      {columns[index]!.name}
                      {direction === 'asc' && <ArrowUp size={14} aria-hidden />}
                      {direction === 'desc' && <ArrowDown size={14} aria-hidden />}
                    </button>
                  </th>
                )
              })}
              <th className="w-20">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ original: row }) => (
              <tr
                key={row.id}
                onClick={(event) => {
                  // The name is a link and the actions are buttons. They handle their own clicks.
                  if (!(event.target as Element).closest('a, button')) navigate(link(row))
                }}
                className="group cursor-pointer"
              >
                {columns.map((column) => (
                  <td
                    key={column.name}
                    className={`px-2.5 py-2 group-hover:bg-page first:rounded-l-card ${column.right ? 'text-right' : ''}`}
                  >
                    {column.cell ? column.cell(row) : column.value(row)}
                  </td>
                ))}
                <td className="rounded-r-card group-hover:bg-page">
                  <div className="flex justify-end">
                    <IconButton
                      icon={Pencil}
                      label={`Edit ${row.name}`}
                      onClick={() => onEdit(row)}
                    />
                    <IconButton
                      icon={Trash2}
                      label={`Delete ${row.name}`}
                      onClick={() => onDelete(row)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
