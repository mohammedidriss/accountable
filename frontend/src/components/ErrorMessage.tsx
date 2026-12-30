import { CircleAlert } from 'lucide-react'
import { Button } from './Button'

type Props = { error: Error | null; retry?: () => void }

export function ErrorMessage({ error, retry }: Props) {
  if (!error) return null
  return (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-card bg-raspberry-pale px-4 py-3 font-medium text-raspberry-text"
    >
      <CircleAlert size={18} className="flex-none" aria-hidden />
      <p className="flex-1">{error.message}</p>
      {retry && (
        <Button look="secondary" onClick={retry} className="text-midnight">
          Try again
        </Button>
      )}
    </div>
  )
}
