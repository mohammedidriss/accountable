import { useState } from 'react'
import {
  newPreview,
  usePreviewImport,
  useSaveImport,
  type Importable,
  type ImportPreview,
} from '../../api/imports'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { ErrorMessage } from '../../components/ErrorMessage'
import { count } from '../../lib/text'
import { ChooseFile } from './ChooseFile'
import { PreviewRows } from './PreviewRows'
import { ResultCounts } from './ResultCounts'
import { SkippedRows } from './SkippedRows'

type Props = { resource: Importable; noun: string; onClose: () => void }

/** Three steps: choose a file, check what it will do, and see what it did. */
export function ImportDialog({ resource, noun, onClose }: Props) {
  const [checked, setChecked] = useState<{ file: File; preview: ImportPreview } | null>(null)
  const check = usePreviewImport(resource)
  const save = useSaveImport(resource)

  if (save.data) {
    const { counts } = save.data
    return (
      <Dialog
        wide
        title={`${count(counts.add + counts.update, noun)} imported`}
        description="A backup of the data as it was before is in the data/backups folder."
        onClose={onClose}
      >
        <div className="grid gap-4">
          <ResultCounts preview={save.data} done />
          <SkippedRows preview={save.data} resource={resource} />
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={onClose}>Done</Button>
        </div>
      </Dialog>
    )
  }

  if (checked) {
    const { file, preview } = checked
    const good = preview.counts.add + preview.counts.update
    const confirm = () =>
      save.mutate(checked, {
        onError: (error) => {
          const changed = newPreview(error)
          if (changed) setChecked({ file, preview: changed })
        },
      })
    return (
      <Dialog
        wide
        title={`Check ${file.name}`}
        description="Nothing has been saved yet."
        onClose={onClose}
      >
        <div className="grid gap-4">
          <ErrorMessage error={save.error} />
          <ResultCounts preview={preview} />
          <PreviewRows rows={preview.rows} />
          <SkippedRows preview={preview} resource={resource} />
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button
            look="secondary"
            onClick={() => {
              setChecked(null)
              save.reset()
            }}
          >
            Choose another file
          </Button>
          <Button onClick={confirm} disabled={good === 0 || save.isPending}>
            {good === 0 ? 'Nothing to import' : `Import ${count(good, noun)}`}
          </Button>
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog
      wide
      title={`Import ${resource}`}
      description="Fill in the template, save it as a CSV file, then choose it here. You can check everything before it is saved."
      onClose={onClose}
    >
      <ChooseFile
        resource={resource}
        noun={noun}
        checking={check.isPending}
        error={check.error}
        onChoose={(file) => check.mutate(file, { onSuccess: setChecked })}
      />
    </Dialog>
  )
}
