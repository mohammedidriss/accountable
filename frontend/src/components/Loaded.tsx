import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ErrorMessage } from './ErrorMessage'

type Props<T> = { query: UseQueryResult<T, Error>; children: (data: T) => ReactNode }

/** Shows what was loaded. If a later reload fails, what was there stays on screen. */
export function Loaded<T>({ query, children }: Props<T>) {
  if (query.data !== undefined) return children(query.data)
  if (query.error) return <ErrorMessage error={query.error} retry={() => query.refetch()} />
  return (
    <p role="status" className="sr-only">
      Loading
    </p>
  )
}
