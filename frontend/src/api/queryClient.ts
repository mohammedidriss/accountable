import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

/** Data counts as out of date at once, so it is read again when the window regains focus. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) =>
          failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  })
}
