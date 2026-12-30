import type { ImportResult, ImportRow } from '../../api/imports'
import { statusInfo, type Status } from '../../lib/contacts'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { stageInfo, type Stage } from '../../lib/stages'

const ORDER: ImportResult[] = ['error', 'update', 'add', 'unchanged']
const LABELS = {
  error: { text: 'Skipped', color: 'bg-raspberry-text text-panel' },
  update: { text: 'Update', color: 'bg-cerulean-pale' },
  add: { text: 'Add', color: 'bg-sea-green-pale' },
  unchanged: { text: 'Unchanged', color: 'bg-lost-pale' },
}

function show(column: string, value: string | number) {
  if (column === 'value') return formatMoney(Number(value))
  if (column === 'probability') return `${value}%`
  if (column === 'close_date') return formatDate(String(value))
  if (column === 'stage') return stageInfo(value as Stage).name
  if (column === 'status') return statusInfo(value as Status).name
  return String(value)
}

const Column = ({ name }: { name: string }) => (
  <span className="figure mr-1.5 text-xs text-muted">{name}</span>
)

/** What each row will do. Errors come first, since those need something done. */
export function PreviewRows({ rows }: { rows: ImportRow[] }) {
  const sorted = ORDER.flatMap((result) => rows.filter((row) => row.result === result))
  return (
    <div
      className="max-h-[max(180px,calc(100vh-510px))] overflow-y-auto rounded-card bg-page"
      tabIndex={0}
      role="region"
      aria-label="Rows in the file"
    >
      <table className="w-full">
        <thead className="sticky top-0 bg-page text-left text-[13px] text-muted">
          <tr>
            <th className="w-16 py-2.5 pl-4 font-medium">Row</th>
            <th className="w-28 py-2.5 font-medium">Result</th>
            <th className="w-48 py-2.5 font-medium">Name</th>
            <th className="py-2.5 pr-4 font-medium">Details</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.number} className="align-top">
              <td className="figure py-2.5 pl-4 text-[13px]">{row.number}</td>
              <td className="py-2">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${LABELS[row.result].color}`}
                >
                  {LABELS[row.result].text}
                </span>
              </td>
              <td className="py-2.5 pr-3 font-semibold wrap-anywhere">{row.name}</td>
              <td className="py-2.5 pr-4 wrap-anywhere">
                <ul className="grid gap-1">
                  {row.errors.map(({ column, message }) => (
                    <li key={column} className="font-medium text-raspberry-text">
                      {column && <Column name={column} />}
                      {message}
                    </li>
                  ))}
                  {row.changes
                    .filter(({ column }) => row.result === 'update' || column !== 'name')
                    .map((change) => (
                      <li key={change.column}>
                        <Column name={change.column} />
                        {row.result === 'update' && (
                          <>
                            <span className="text-muted">
                              {change.old === null ? 'blank' : show(change.column, change.old)}
                            </span>{' '}
                            to{' '}
                          </>
                        )}
                        <span className="font-medium">{show(change.column, change.new)}</span>
                      </li>
                    ))}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
