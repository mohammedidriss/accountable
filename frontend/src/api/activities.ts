import { useMutation, useQueryClient } from '@tanstack/react-query'
import { request } from './client'
import type { Activity } from './types'

type ActivityValues = Partial<
  Pick<
    Activity,
    | 'kind'
    | 'description'
    | 'occurred_at'
    | 'follow_up_date'
    | 'follow_up_done'
    | 'contact_id'
    | 'deal_id'
  >
>

/** Logs an activity, or changes the one with this id. */
export function useSaveActivity(id?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: ActivityValues) =>
      id
        ? request<Activity>('PATCH', `/activities/${id}`, values)
        : request<Activity>('POST', '/activities', values),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

export function useDeleteActivity(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => request<void>('DELETE', `/activities/${id}`),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}
