import { formatDollars } from '../lib/money'

/** An amount with its currency. The size and weight come from `className`. */
export function Money({ value, className = '' }: { value: number; className?: string }) {
  return (
    <span className={`figure ${className}`}>
      {formatDollars(value)} <span className="text-xs font-medium text-muted">USD</span>
    </span>
  )
}
