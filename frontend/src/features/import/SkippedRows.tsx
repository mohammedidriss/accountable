import { Download } from 'lucide-react'
import type { Importable, ImportPreview } from '../../api/imports'
import { Button } from '../../components/Button'
import { count } from '../../lib/text'

function download(name: string, text: string) {
  // The mark at the start tells Excel the file is UTF-8, so accents survive.
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type Props = { preview: ImportPreview; resource: Importable }

export function SkippedRows({ preview, resource }: Props) {
  const { skipped_csv: text, counts } = preview
  if (!text) return null
  return (
    <div className="flex items-center justify-between gap-4 rounded-card bg-raspberry-pale px-4 py-3">
      <p>
        {count(counts.error, 'row')} skipped. Download {counts.error === 1 ? 'it' : 'them'} with
        what to fix, correct the file and import it.
      </p>
      <Button
        look="secondary"
        icon={Download}
        onClick={() => download(`${resource}-skipped.csv`, text)}
      >
        Download skipped rows
      </Button>
    </div>
  )
}
