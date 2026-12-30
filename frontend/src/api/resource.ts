import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { request } from './client'
import type { DeleteImpact } from './types'

export type ResourceName = 'organizations' | 'contacts' | 'deals'

/** Field values to save. For an edit, only the fields that changed. */
export type Values = Record<string, string | number | null>

/**
 * The hooks each kind of record needs. Records show up in each other's lists, counts and
 * timelines, so every change reloads whatever is on screen.
 */
export function createResource<Item extends { id: string; name: string }, Detail extends Item>(
  name: ResourceName,
) {
  return {
    name,

    useList: () =>
      useQuery({ queryKey: [name], queryFn: () => request<Item[]>('GET', `/${name}`) }),

    useOne: (id: string) =>
      useQuery({
        queryKey: [name, id],
        queryFn: () => request<Detail>('GET', `/${name}/${id}`),
      }),

    useDeleteImpact: (id: string) =>
      useQuery({
        queryKey: [name, id, 'delete-impact'],
        queryFn: () => request<DeleteImpact>('GET', `/${name}/${id}/delete-impact`),
        gcTime: 0,
      }),

    /** Creates a record, or changes the one with this id. */
    useSave: (id?: string) => {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: (values: Values) =>
          id
            ? request<Item>('PATCH', `/${name}/${id}`, values)
            : request<Item>('POST', `/${name}`, values),
        onSuccess: () => queryClient.invalidateQueries(),
      })
    },

    useDelete: (id: string) => {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: () => request<void>('DELETE', `/${name}/${id}`),
        onSuccess: () =>
          // The deleted record's own page may still be open. Reading it again would fail.
          queryClient.invalidateQueries({
            predicate: ({ queryKey }) => !(queryKey[0] === name && queryKey[1] === id),
          }),
      })
    },
  }
}

export type Resource = ReturnType<typeof createResource>
