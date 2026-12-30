import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

/**
 * Data counts as out of date at once, so it is read again when the window regains focus.
 * The backend is on this computer, so nothing waits for an internet connection.
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { networkMode: 'always' },
      queries: {
        networkMode: 'always',
        retry: (failures, error) =>
          failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  })
}
