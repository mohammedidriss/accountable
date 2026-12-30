import { Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { ErrorMessage } from './ErrorMessage'

type Props = {
  title: string
  children: ReactNode
  error: Error | null
  busy: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({ title, children, error, busy, onConfirm, onClose }: Props) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="grid gap-5">
        <div className="grid gap-2">{children}</div>
        <ErrorMessage error={error} />
        <div className="flex justify-end gap-2.5">
          <Button look="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button look="danger" icon={Trash2} onClick={onConfirm} disabled={busy}>
            Delete
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
