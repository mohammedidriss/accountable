import type { ImportPreview } from '../../api/imports'
import { count } from '../../lib/text'

const tiles = [
  { result: 'add', before: 'to add', after: 'added', color: 'bg-sea-green-pale' },
  { result: 'update', before: 'to update', after: 'updated', color: 'bg-cerulean-pale' },
  { result: 'unchanged', before: 'unchanged', after: 'unchanged', color: 'bg-page' },
  { result: 'error', before: 'skipped', after: 'skipped', color: 'bg-raspberry-pale' },
] as const

type Props = { preview: ImportPreview; done?: boolean }

export function ResultCounts({ preview, done }: Props) {
  const created = preview.new_organizations
  return (
    <div>
      <ul aria-label="Rows" className="grid grid-cols-4 gap-2.5">
        {tiles.map(({ result, before, after, color }) => (
          <li
            key={result}
            className={`rounded-card p-4 ${result === 'error' && !preview.counts.error ? 'bg-page' : color}`}
          >
            <span className="figure block text-2xl leading-tight font-semibold">
              {preview.counts[result]}
            </span>
            {done ? after : before}
          </li>
        ))}
      </ul>
      {created.length > 0 && (
        <p className="mt-3.5 wrap-anywhere">
          {count(created.length, 'new organization')} {done ? 'created' : 'will be created'}:{' '}
          <b className="font-semibold">{created.join(', ')}</b>
        </p>
      )}
    </div>
  )
}
